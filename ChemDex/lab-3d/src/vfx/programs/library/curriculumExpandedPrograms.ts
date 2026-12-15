/**
 * curriculumExpandedPrograms.ts — Comprehensive Curriculum-Wide Reaction & VFX Library
 *
 * Covers KHTN 8–9 & Hóa học 10–12 (GDPT 2018) + classical analytical demonstrations:
 *  - Complete metal activity series displacements (Ag, Cu, Pb, Fe plating)
 *  - Alkali & alkaline-earth water/oxide/hydroxide chemistry
 *  - Metals with dilute mineral & organic acids + amphoteric alkali dissolution
 *  - Classic qualitative analysis, redox decolorizations & thermal volcano/O2 prep
 *  - Organic chemistry in Free Sandbox: Tollens silver mirror, polyol Cu(OH)2 complexes,
 *    esterification phase separation, phenol + Br2, glucose + Br2, ethanol + Na
 *
 * Every quantitative reaction is strictly atom- and charge-balanced.
 */

import { ReactionProgram } from '../../../shared/programSchema';

export const CURRICULUM_EXPANDED_PROGRAMS: ReactionProgram[] = [
  // =========================================================================
  // A. COMPLETE METAL ACTIVITY SERIES & DISPLACEMENT PLATING (12 programs)
  // =========================================================================

  // 1. Fe + 2AgNO3 -> Fe(NO3)2 + 2Ag
  {
    schema: 'chemdex.program/1',
    id: 'fe_agno3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(s) + 2AgNO3(aq) -> Fe(NO3)2(aq) + 2Ag(s)',
      ionic: 'Fe(s) + 2Ag+(aq) -> Fe(2+)(aq) + 2Ag(s)',
      species: [
        { formula: 'Fe', role: 'reactant', coeff: 1, phase: 's', colorHex: '#64748b' },
        { formula: 'AgNO3', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'Fe(NO3)2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#d1fae5' },
        { formula: 'Ag', role: 'product', coeff: 2, phase: 's', colorHex: '#f1f5f9' },
      ],
      deltaH_kJ_per_mol: -300.3,
      kinetics: { model: 'diffusion_limited', halfTime_s: 4.0, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.08, 0.94], intensity: 1.4, params: { metalColor: '#f1f5f9', growthSpeed: 0.85 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bottom', window: [0.18, 0.98], intensity: 1.0, params: { color: '#f8fafc' } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.15, 0.95], intensity: 0.9, params: { startColor: '#ffffff', endColor: '#d1fae5', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#d1fae5',
        liquidOpacity: 0.95,
        turbidity: 0.04,
        solidsRemaining: [{ formula: 'Fe', mass_g: 'fromLedger', morphologyChange: 'silver_plated_iron' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Lớp rêu bạc mịn màu xám bạc mờ (dạng lông tơ dày ngắn) phủ quanh phần sắt ngập dung dịch, khác với nhánh kim dài lấp lánh trên đồng; dung dịch chuyển xanh lục rất nhạt.',
      observation_en: 'A dense, fuzzy velvety grey-silver mossy coat grows over the iron (shorter and more matte than copper-grown needles) as the solution turns faint pale green.',
      why_vi: 'Sắt khử Ag⁺ với ΔE° = +1.24 V mạnh hơn đồng (+0.46 V), tốc độ tạo mầm nhanh tạo các sợi bạc mảnh dày dạng rêu xốp thay vì tinh thể kim lớn sắc cạnh.',
      why_en: 'Iron reduces Ag+ faster than copper (ΔE° = +1.24 V vs +0.46 V), favoring dense mossy grey-silver tufts over long geometric needles.',
    },
    confidence: 1.0,
  },

  // 2. Fe + CuCl2 -> FeCl2 + Cu
  {
    schema: 'chemdex.program/1',
    id: 'fe_cucl2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(s) + CuCl2(aq) -> FeCl2(aq) + Cu(s)',
      ionic: 'Fe(s) + Cu(2+)(aq) -> Fe(2+)(aq) + Cu(s)',
      species: [
        { formula: 'Fe', role: 'reactant', coeff: 1, phase: 's', colorHex: '#64748b' },
        { formula: 'CuCl2', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#0d9488' },
        { formula: 'FeCl2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#d1fae5' },
        { formula: 'Cu', role: 'product', coeff: 1, phase: 's', colorHex: '#b45309' },
      ],
      deltaH_kJ_per_mol: -153.9,
      kinetics: { model: 'diffusion_limited', halfTime_s: 3.8, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.08, 0.92], intensity: 1.25, params: { metalColor: '#b45309', growthSpeed: 0.7 } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.9], intensity: 0.7, params: { initialShape: 'nail', erosionRate: 0.08 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.0, params: { startColor: '#0d9488', endColor: '#d1fae5', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#d1fae5',
        liquidOpacity: 0.95,
        turbidity: 0.05,
        solidsRemaining: [{ formula: 'Fe', mass_g: 'fromLedger', morphologyChange: 'copper_plated_nail' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Lớp đồng sần hạt thô (nodular) màu đỏ nâu sẫm bám dày và xốp hơn rõ rệt so với trong CuSO₄; dung dịch xanh ngọc CuCl₂ nhạt dần sang xanh lục nhạt.',
      observation_en: 'A thicker, rougher dark brick-brown nodular copper crust builds rapidly on iron while the teal CuCl2 solution fades toward pale green.',
      why_vi: 'Ion Cl⁻ kích thước nhỏ phá vỡ nhanh màng oxit sắt và gây ăn mòn lỗ vi pin điện hóa, đẩy mạnh tốc độ tạo mầm tạo vỏ đồng hạt thô xốp dễ bong hơn môi trường sunfat.',
      why_en: 'Aggressive Cl⁻ depassivation and pitting micro-cells accelerate nucleation, producing a coarser, darker nodular copper crust than in CuSO4.',
    },
    confidence: 1.0,
  },

  // 3. 2Al + 3CuSO4 -> Al2(SO4)3 + 3Cu
  {
    schema: 'chemdex.program/1',
    id: 'al_cuso4',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Al(s) + 3CuSO4(aq) -> Al2(SO4)3(aq) + 3Cu(s)',
      ionic: '2Al(s) + 3Cu(2+)(aq) -> 2Al(3+)(aq) + 3Cu(s)',
      species: [
        { formula: 'Al', role: 'reactant', coeff: 2, phase: 's', colorHex: '#cbd5e1' },
        { formula: 'CuSO4', role: 'reactant', coeff: 3, phase: 'aq', colorHex: '#0284c7' },
        { formula: 'Al2(SO4)3', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Cu', role: 'product', coeff: 3, phase: 's', colorHex: '#b45309' },
      ],
      deltaH_kJ_per_mol: -1256.3,
      kinetics: { model: 'induction_then_fast', halfTime_s: 4.2, induction_s: 1.2, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.15, 0.94], intensity: 1.25, params: { metalColor: '#b45309', growthSpeed: 0.75 } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.15, 0.9], intensity: 0.85, params: { initialShape: 'foil', erosionRate: 0.14 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.18, 0.95], intensity: 1.1, params: { startColor: '#0284c7', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.08,
        solidsRemaining: [{ formula: 'Al', mass_g: 'fromLedger', morphologyChange: 'copper_sponge_coated' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Do màng thụ động Al₂O₃ bền trong môi trường sunfat, đồng chỉ kết tinh cục bộ tại các điểm xước/mép lá nhôm thành cụm hạt cầu (globular) màu đỏ nâu thay vì phủ đều toàn bộ bề mặt.',
      observation_en: 'Protected by Al2O3 in pure sulfate solution, copper nucleates slowly as isolated reddish-brown globular bead clusters at localized surface defects.',
      why_vi: 'Ion SO₄²⁻ khó xuyên thủng lớp oxit bảo vệ Al₂O₃ (khác hẳn ion Cl⁻ trong CuCl₂), nên phản ứng bị kìm hãm mạnh và chỉ mọc cụm hạt cầu tại vi khuyết tật.',
      why_en: 'Sulfate ions poorly penetrate native Al2O3 passivation (unlike Cl⁻ in CuCl2), restricting copper deposition to localized globular crystallites.',
    },
    confidence: 1.0,
  },

  // 4. 2Al + 3CuCl2 -> 2AlCl3 + 3Cu (Classic exothermic foil-eating copper displacement!)
  {
    schema: 'chemdex.program/1',
    id: 'al_cucl2',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Al(s) + 3CuCl2(aq) -> 2AlCl3(aq) + 3Cu(s)',
      ionic: '2Al(s) + 3Cu(2+)(aq) -> 2Al(3+)(aq) + 3Cu(s)',
      species: [
        { formula: 'Al', role: 'reactant', coeff: 2, phase: 's', colorHex: '#cbd5e1' },
        { formula: 'CuCl2', role: 'reactant', coeff: 3, phase: 'aq', colorHex: '#0d9488' },
        { formula: 'AlCl3', role: 'product', coeff: 2, phase: 'aq' },
        { formula: 'Cu', role: 'product', coeff: 3, phase: 's', colorHex: '#9a3412' },
      ],
      deltaH_kJ_per_mol: -1256.3,
      kinetics: { model: 'surface_limited', halfTime_s: 2.4, stirSensitivity: 0.85 },
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.05, 0.9], intensity: 1.45, params: { metalColor: '#9a3412', growthSpeed: 1.0 } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.04, 0.88], intensity: 1.2, params: { initialShape: 'foil', erosionRate: 0.25 } },
        { id: 'steam', atom: 'hotSteamPlume', anchor: 'rim', window: [0.2, 0.85], intensity: 0.65, params: { intensity: 0.65 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.08, 0.9], intensity: 1.2, params: { startColor: '#0d9488', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.12,
        solidsRemaining: [{ formula: 'Al', mass_g: 'fromLedger', morphologyChange: 'copper_sponge_coated' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Lá nhôm phản ứng cực nhanh, tỏa nhiệt mạnh kèm sủi bọt khí H₂ phụ; đồng xốp dạng san hô/bông màu đỏ gạch (coral sponge) mọc phồng dày đặc khi dung dịch xanh ngọc mất màu.',
      observation_en: 'Aluminum reacts vigorously and exothermically in CuCl2 with side H2 fizzing; voluminous fluffy brick-red coral-like copper sponge blooms rapidly as the teal solution clears.',
      why_vi: 'Ion Cl⁻ xuyên thủng nhanh màng Al₂O₃ giải phóng ΔE° = +2.00 V tại các vi pin điện hóa dày đặc, làm đồng kết tủa xốp dạng san hô phồng thể tích và kèm phản ứng phụ Al với nước sinh H₂.',
      why_en: 'Chloride pitting breaches Al2O3 rapidly, unleashing ΔE° = +2.00 V to grow bulky porous coral-like copper sponge alongside H2 evolution.',
    },
    confidence: 1.0,
  },

  // 5. Al + 3AgNO3 -> Al(NO3)3 + 3Ag
  {
    schema: 'chemdex.program/1',
    id: 'al_agno3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Al(s) + 3AgNO3(aq) -> Al(NO3)3(aq) + 3Ag(s)',
      ionic: 'Al(s) + 3Ag+(aq) -> Al(3+)(aq) + 3Ag(s)',
      species: [
        { formula: 'Al', role: 'reactant', coeff: 1, phase: 's', colorHex: '#cbd5e1' },
        { formula: 'AgNO3', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'Al(NO3)3', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Ag', role: 'product', coeff: 3, phase: 's', colorHex: '#f1f5f9' },
      ],
      deltaH_kJ_per_mol: -847.8,
      kinetics: { model: 'induction_then_fast', halfTime_s: 4.0, induction_s: 1.0 },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.12, 0.94], intensity: 1.4, params: { metalColor: '#f1f5f9', growthSpeed: 0.85 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bottom', window: [0.2, 0.98], intensity: 1.0, params: { color: '#f8fafc' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.04,
        solidsRemaining: [{ formula: 'Al', mass_g: 'fromLedger', morphologyChange: 'silver_dendrite_tree' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Tại các vết phá màng Al₂O₃ xuất hiện từng cụm bột xốp bạc màu xám sẫm mờ kèm vi bọt khí H₂; dung dịch Al(NO₃)₃ giữ trong suốt không màu.',
      observation_en: 'Dark grey-silver spongy metallic silver clumps erupt locally at oxide-film breaches alongside micro-H2 bubbles while the solution stays clear.',
      why_vi: 'Khi màng Al₂O₃ bị phá cục bộ, hiệu thế lớn (ΔE° = +2.46 V) cùng bọt H₂ gây xáo trộn khiến bạc kết tủa dạng cụm bột xốp xám thay vì nhánh cây sắc nét.',
      why_en: 'High local overpotential (ΔE° = +2.46 V) and micro-H2 turbulence at breached Al2O3 spots favor dark spongy silver clumps over ordered needles.',
    },
    confidence: 1.0,
  },

  // 6. Zn + CuCl2 -> ZnCl2 + Cu
  {
    schema: 'chemdex.program/1',
    id: 'zn_cucl2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Zn(s) + CuCl2(aq) -> ZnCl2(aq) + Cu(s)',
      ionic: 'Zn(s) + Cu(2+)(aq) -> Zn(2+)(aq) + Cu(s)',
      species: [
        { formula: 'Zn', role: 'reactant', coeff: 1, phase: 's', colorHex: '#94a3b8' },
        { formula: 'CuCl2', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#0d9488' },
        { formula: 'ZnCl2', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Cu', role: 'product', coeff: 1, phase: 's', colorHex: '#78350f' },
      ],
      deltaH_kJ_per_mol: -218.7,
      kinetics: { model: 'surface_limited', halfTime_s: 2.2, stirSensitivity: 0.85 },
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0, 0.9], intensity: 1.15, params: { initialShape: 'granule', erosionRate: 0.2 } },
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.06, 0.92], intensity: 1.2, params: { metalColor: '#78350f', growthSpeed: 0.85 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.88], intensity: 1.15, params: { startColor: '#0d9488', endColor: '#ffffff', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0.95,
        turbidity: 0.08,
        solidsRemaining: [{ formula: 'Zn', mass_g: 'fromLedger', morphologyChange: 'spongy_copper_coated' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kẽm phủ lớp đồng xốp nâu đỏ nhanh chóng, dung dịch xanh lục lam của CuCl₂ mất màu dần thành không màu.',
      observation_en: 'Spongy reddish-brown copper coats the zinc granules while the teal CuCl2 solution decolorizes completely.',
      why_vi: 'Kẽm đẩy đồng ra khỏi dung dịch CuCl₂ tạo muối kẽm clorua tan không màu và đồng kim loại.',
      why_en: 'Zinc displaces Cu2+ from CuCl2(aq) yielding colorless ZnCl2(aq) and metallic copper.',
    },
    confidence: 1.0,
  },

  // 7. Zn + FeSO4 -> ZnSO4 + Fe
  {
    schema: 'chemdex.program/1',
    id: 'zn_feso4',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Zn(s) + FeSO4(aq) -> ZnSO4(aq) + Fe(s)',
      ionic: 'Zn(s) + Fe(2+)(aq) -> Zn(2+)(aq) + Fe(s)',
      species: [
        { formula: 'Zn', role: 'reactant', coeff: 1, phase: 's', colorHex: '#94a3b8' },
        { formula: 'FeSO4', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#a7f3d0' },
        { formula: 'ZnSO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Fe', role: 'product', coeff: 1, phase: 's', colorHex: '#475569' },
      ],
      deltaH_kJ_per_mol: -64.8,
      kinetics: { model: 'diffusion_limited', halfTime_s: 5.0 },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.12, 0.92], intensity: 0.9, params: { metalColor: '#475569', growthSpeed: 0.55 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.15, 0.95], intensity: 0.85, params: { startColor: '#a7f3d0', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.04,
        solidsRemaining: [{ formula: 'Zn', mass_g: 'fromLedger', morphologyChange: 'iron_coated' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Một lớp sắt mịn màu xám sẫm bám trên bề mặt hạt kẽm, sắc xanh lục rất nhạt của dung dịch FeSO₄ nhạt dần.',
      observation_en: 'Fine dark-gray metallic iron deposits onto zinc while the faint pale-green FeSO4 hue fades.',
      why_vi: 'Kẽm hoạt động mạnh hơn sắt (E° Zn²⁺/Zn = -0.76 V < Fe²⁺/Fe = -0.44 V) nên khử được ion Fe²⁺.',
      why_en: 'Zinc (-0.76 V) is more reducing than iron (-0.44 V), slowly reducing Fe2+ to metallic iron.',
    },
    confidence: 1.0,
  },

  // 8. Mg + FeSO4 -> MgSO4 + Fe
  {
    schema: 'chemdex.program/1',
    id: 'mg_feso4',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Mg(s) + FeSO4(aq) -> MgSO4(aq) + Fe(s)',
      ionic: 'Mg(s) + Fe(2+)(aq) -> Mg(2+)(aq) + Fe(s)',
      species: [
        { formula: 'Mg', role: 'reactant', coeff: 1, phase: 's', colorHex: '#cbd5e1' },
        { formula: 'FeSO4', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#a7f3d0' },
        { formula: 'MgSO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Fe', role: 'product', coeff: 1, phase: 's', colorHex: '#475569' },
      ],
      deltaH_kJ_per_mol: -377.8,
      kinetics: { model: 'surface_limited', halfTime_s: 3.0 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.08, 0.92], intensity: 1.1, params: { metalColor: '#475569', growthSpeed: 0.75 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.92], intensity: 0.9, params: { startColor: '#a7f3d0', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.06,
        solidsRemaining: [{ formula: 'Mg', mass_g: 'fromLedger', morphologyChange: 'iron_coated' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dải magie bị phủ lớp sắt bột màu xám đen, dung dịch FeSO₄ mất sắc xanh lục nhạt.',
      observation_en: 'Dark metallic iron coats the magnesium ribbon as the faint green FeSO4 solution clears.',
      why_vi: 'Magie là kim loại hoạt động mạnh, khử nhanh ion Fe²⁺ thành sắt kim loại.',
      why_en: 'Magnesium strongly reduces Fe2+ ions to metallic iron while forming colorless MgSO4(aq).',
    },
    confidence: 1.0,
  },

  // 9. Mg + 2AgNO3 -> Mg(NO3)2 + 2Ag
  {
    schema: 'chemdex.program/1',
    id: 'mg_agno3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Mg(s) + 2AgNO3(aq) -> Mg(NO3)2(aq) + 2Ag(s)',
      ionic: 'Mg(s) + 2Ag+(aq) -> Mg(2+)(aq) + 2Ag(s)',
      species: [
        { formula: 'Mg', role: 'reactant', coeff: 1, phase: 's', colorHex: '#cbd5e1' },
        { formula: 'AgNO3', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'Mg(NO3)2', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Ag', role: 'product', coeff: 2, phase: 's', colorHex: '#f1f5f9' },
      ],
      deltaH_kJ_per_mol: -678.1,
      kinetics: { model: 'surface_limited', halfTime_s: 2.5 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.06, 0.92], intensity: 1.5, params: { metalColor: '#f1f5f9', growthSpeed: 0.95 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bottom', window: [0.14, 0.98], intensity: 1.1, params: { color: '#ffffff' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.05,
        solidsRemaining: [{ formula: 'Mg', mass_g: 'fromLedger', morphologyChange: 'silver_dendrite_tree' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Phản ứng xảy ra cực mạnh, tỏa nhiệt và sủi bọt khí H₂ phụ: bạc tách ra dạng khối bột xốp màu xám than mờ bám tơi quanh magie thay vì tinh thể kim trắng.',
      observation_en: 'Violent exothermic reduction with concurrent H2 fizzing precipitates matte dark charcoal-grey powdery/spongy silver clumps on magnesium.',
      why_vi: 'Hiệu thế khổng lồ giữa Mg (-2.37 V) và Ag (+0.80 V, ΔE° = +3.17 V) kết hợp bọt H₂ phá vỡ hoàn toàn đối xứng tăng trưởng tinh thể, tạo hạt bạc siêu mịn tối màu.',
      why_en: 'Extreme overpotential (ΔE° = +3.17 V) and vigorous H2 agitation shatter crystal symmetry into dark matte powdery silver aggregates.',
    },
    confidence: 1.0,
  },

  // 10. Zn + Pb(NO3)2 -> Zn(NO3)2 + Pb ("Lead Tree / Cây Chì")
  {
    schema: 'chemdex.program/1',
    id: 'zn_pbno32',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Zn(s) + Pb(NO3)2(aq) -> Zn(NO3)2(aq) + Pb(s)',
      ionic: 'Zn(s) + Pb(2+)(aq) -> Zn(2+)(aq) + Pb(s)',
      species: [
        { formula: 'Zn', role: 'reactant', coeff: 1, phase: 's', colorHex: '#94a3b8' },
        { formula: 'Pb(NO3)2', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'Zn(NO3)2', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Pb', role: 'product', coeff: 1, phase: 's', colorHex: '#64748b' },
      ],
      deltaH_kJ_per_mol: -152.2,
      kinetics: { model: 'diffusion_limited', halfTime_s: 4.5 },
    },
    visual: {
      duration_s: 9.0,
      timeline: [
        { id: 'dendrite', atom: 'surfaceDendriteGrowth', anchor: 'bottom', window: [0.08, 0.95], intensity: 1.45, params: { metalColor: '#676b70', growthSpeed: 0.85 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bottom', window: [0.2, 0.98], intensity: 0.85, params: { color: '#cbd5e1' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.04,
        solidsRemaining: [{ formula: 'Zn', mass_g: 'fromLedger', morphologyChange: 'lead_dendrite_tree' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Các phiến lá tinh thể chì mỏng phẳng ánh kim xám xanh dạng lá dương xỉ răng cưa (Cây Chì / Arbor Saturni) mọc tỏa đẹp mắt trên kẽm — bản dẹt rộng khác hẳn tinh thể kim của bạc.',
      observation_en: 'Broad, flat, shiny bluish-grey metallic fern-like leaf blades ("Lead Tree / Arbor Saturni") branch cleanly outward from the zinc surface.',
      why_vi: 'Kẽm khử ion Pb²⁺ (ΔE° = +0.63 V); chì kết tinh mạng FCC ưu tiên phát triển mặt phẳng năng lượng thấp tạo các phiến lá 2D hình lá dương xỉ sáng ánh kim.',
      why_en: 'Zinc reduces Pb2+ (ΔE° = +0.63 V) into diffusion-limited FCC laminar metallic fern blades rather than narrow needles.',
    },
    confidence: 1.0,
  },

  // 11. Fe + 2FeCl3 -> 3FeCl2 (Classic Hóa 12 Iron redox!)
  {
    schema: 'chemdex.program/1',
    id: 'fe_fecl3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(s) + 2FeCl3(aq) -> 3FeCl2(aq)',
      ionic: 'Fe(s) + 2Fe(3+)(aq) -> 3Fe(2+)(aq)',
      species: [
        { formula: 'Fe', role: 'reactant', coeff: 1, phase: 's', colorHex: '#64748b' },
        { formula: 'FeCl3', role: 'reactant', coeff: 2, phase: 'aq', colorHex: '#d97706' },
        { formula: 'FeCl2', role: 'product', coeff: 3, phase: 'aq', colorHex: '#d1fae5' },
      ],
      deltaH_kJ_per_mol: -170.3,
      kinetics: { model: 'surface_limited', halfTime_s: 3.5, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.9], intensity: 0.9, params: { initialShape: 'granule', erosionRate: 0.15 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.25, params: { startColor: '#d97706', endColor: '#d1fae5', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#d1fae5',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sắt tan dần không sủi bọt khí, dung dịch màu vàng nâu hổ phách của FeCl₃ chuyển dần sang xanh lục nhạt của FeCl₂.',
      observation_en: 'Iron dissolves silently without gas evolution as amber FeCl3 fades to pale green FeCl2.',
      why_vi: 'Ion Fe³⁺ oxi hóa sắt kim loại thành ion Fe²⁺ theo quy tắc alpha trong dãy điện hóa (Hóa 12).',
      why_en: 'Fe3+ oxidizes metallic Fe to Fe2+ cleanly according to standard redox potentials.',
    },
    confidence: 1.0,
  },

  // 12. Cu + 2FeCl3 -> CuCl2 + 2FeCl2 (PCB Copper Etching - Hóa 12!)
  {
    schema: 'chemdex.program/1',
    id: 'cu_fecl3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Cu(s) + 2FeCl3(aq) -> CuCl2(aq) + 2FeCl2(aq)',
      ionic: 'Cu(s) + 2Fe(3+)(aq) -> Cu(2+)(aq) + 2Fe(2+)(aq)',
      species: [
        { formula: 'Cu', role: 'reactant', coeff: 1, phase: 's', colorHex: '#b45309' },
        { formula: 'FeCl3', role: 'reactant', coeff: 2, phase: 'aq', colorHex: '#d97706' },
        { formula: 'CuCl2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0d9488' },
        { formula: 'FeCl2', role: 'product', coeff: 2, phase: 'aq', colorHex: '#a7f3d0' },
      ],
      deltaH_kJ_per_mol: -16.4,
      kinetics: { model: 'surface_limited', halfTime_s: 4.2, stirSensitivity: 0.85 },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 0.95, params: { initialShape: 'turnings', erosionRate: 0.16 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.25, params: { startColor: '#d97706', endColor: '#0d9488', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#0d9488',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Đồng kim loại tan dần không sủi bọt, dung dịch màu vàng nâu FeCl₃ chuyển sang màu xanh ngọc lục bảo đặc trưng (ứng dụng ăn mòn mạch in PCB).',
      observation_en: 'Metallic copper etches smoothly without bubbles as amber FeCl3 turns deep emerald-teal (classic PCB etching).',
      why_vi: 'Cặp Fe³⁺/Fe²⁺ (+0.77 V) có tính oxi hóa mạnh hơn Cu²⁺/Cu (+0.34 V) nên FeCl₃ hòa tan được đồng kim loại.',
      why_en: 'Fe3+/Fe2+ (+0.77 V) oxidizes copper (+0.34 V) into Cu2+ and Fe2+, dissolving metallic copper cleanly.',
    },
    confidence: 1.0,
  },

  // =========================================================================
  // B. ALKALI/ALKALINE EARTH + WATER & OXIDE/HYDROXIDE DISSOLUTION (11 programs)
  // =========================================================================

  // 13. 2Li + 2H2O -> 2LiOH + H2
  {
    schema: 'chemdex.program/1',
    id: 'li_h2o',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Li(s) + 2H2O(l) -> 2LiOH(aq) + H2(g)',
      ionic: '2Li(s) + 2H2O(l) -> 2Li+(aq) + 2OH-(aq) + H2(g)',
      species: [
        { formula: 'Li', role: 'reactant', coeff: 2, phase: 's' },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'LiOH', role: 'product', coeff: 2, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -445.3,
      kinetics: { model: 'surface_limited', halfTime_s: 2.4 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive'],
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'skitter', atom: 'meniscusDepression', anchor: 'surface', window: [0, 0.92], intensity: 0.95, params: { depth_mm: 2.5, radius_mm: 5.5 } },
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'meniscus', window: [0, 0.92], intensity: 1.0, params: { bubbleRate: 40, meanRadius_mm: 1.2, gasSpecies: 'H2' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.02,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Viên liti nổi và lướt nhẹ trên mặt nước, sủi bọt khí H₂ đều đặn và tan dần tạo dung dịch kiềm LiOH (không bùng lửa như K).',
      observation_en: 'Lithium floats and skitters briskly across the water surface with vigorous H2 fizzing, dissolving into alkaline LiOH.',
      why_vi: 'Liti nhẹ hơn nước (0.53 g/cm³) và là kim loại kiềm hoạt động mạnh nhưng êm dịu hơn Na và K.',
      why_en: 'Lithium floats due to its low density (0.534 g/cm3) and reduces water steadily without melting into a sphere.',
    },
    confidence: 1.0,
  },

  // 14. Ca + 2H2O -> Ca(OH)2(s) + H2
  {
    schema: 'chemdex.program/1',
    id: 'ca_h2o',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Ca(s) + 2H2O(l) -> Ca(OH)2(s) + H2(g)',
      species: [
        { formula: 'Ca', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'Ca(OH)2', role: 'product', coeff: 1, phase: 's', colorHex: '#f8fafc' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -413.5,
      kinetics: { model: 'surface_limited', halfTime_s: 2.8 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive'],
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0, 0.9], intensity: 1.2, params: { bubbleRate: 52, meanRadius_mm: 1.4, gasSpecies: 'H2' } },
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0.12, 0.92], intensity: 0.9, params: { morphology: 'fine_powder', color: '#f8fafc', nucleationRate: 30 } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0, 0.9], intensity: 1.0, params: { initialShape: 'granule', erosionRate: 0.2 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.92,
        turbidity: 0.62,
        precipitate: { substance: 'Ca(OH)2', morphology: 'fine_powder', color: '#f8fafc', mass_g: 'fromLedger' },
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Hạt canxi chìm xuống đáy, sủi bọt khí H₂ mạnh mẽ kéo theo luồng vẩn đục trắng sữa Ca(OH)₂ lan khắp bình và tỏa nhiệt.',
      observation_en: 'Calcium sinks and effervesces vigorously with H2 streams while milky white Ca(OH)2 clouds the solution.',
      why_vi: 'Canxi phản ứng ngay với nước lạnh tạo khí H₂ và Ca(OH)₂ ít tan nên làm đục dung dịch.',
      why_en: 'Calcium reacts briskly with cold water producing H2 gas and sparingly soluble white Ca(OH)2 suspension.',
    },
    confidence: 1.0,
  },

  // 15. CaO + H2O -> Ca(OH)2 (Slaking lime / Tôi vôi - exothermic!)
  {
    schema: 'chemdex.program/1',
    id: 'cao_h2o_slaking',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CaO(s) + H2O(l) -> Ca(OH)2(s)',
      species: [
        { formula: 'CaO', role: 'reactant', coeff: 1, phase: 's', colorHex: '#f8fafc' },
        { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'Ca(OH)2', role: 'product', coeff: 1, phase: 's', colorHex: '#f8fafc' },
      ],
      deltaH_kJ_per_mol: -64.5,
      kinetics: { model: 'surface_limited', halfTime_s: 2.2 },
      hazards: ['GHS05_corrosive'],
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'steam', atom: 'hotSteamPlume', anchor: 'rim', window: [0.1, 0.88], intensity: 0.85, params: { intensity: 0.85 } },
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bottom', window: [0.08, 0.9], intensity: 1.0, params: { morphology: 'fine_powder', color: '#f8fafc', nucleationRate: 35 } },
        { id: 'schlieren', atom: 'schlierenStreaks', anchor: 'bulk', window: [0.05, 0.85], intensity: 0.8, params: { intensity: 0.8, streakScale: 0.14, lifespan_s: 3.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.9,
        turbidity: 0.72,
        precipitate: { substance: 'Ca(OH)2', morphology: 'fine_powder', color: '#f8fafc', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Vôi sống (CaO) phản ứng tỏa nhiệt rất mạnh làm nóng bình, bốc hơi nước nghi ngút và tạo hỗn hợp nước vôi trắng đục Ca(OH)₂.',
      observation_en: 'Quicklime (CaO) slakes vigorously with strong heat, rising steam wisps, and milky white Ca(OH)2 slurry.',
      why_vi: 'Phản ứng tôi vôi CaO + H₂O -> Ca(OH)₂ tỏa nhiệt mạnh (ΔH ≈ -65 kJ/mol) và tạo bazơ ít tan màu trắng.',
      why_en: 'Hydration of calcium oxide is strongly exothermic and produces sparingly soluble calcium hydroxide.',
    },
    confidence: 1.0,
  },

  // 16. CuO + 2HCl -> CuCl2 + H2O
  {
    schema: 'chemdex.program/1',
    id: 'cuo_hcl_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CuO(s) + 2HCl(aq) -> CuCl2(aq) + H2O(l)',
      ionic: 'CuO(s) + 2H+(aq) -> Cu(2+)(aq) + H2O(l)',
      species: [
        { formula: 'CuO', role: 'reactant', coeff: 1, phase: 's', colorHex: '#1e293b' },
        { formula: 'HCl', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'CuCl2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0d9488' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -63.8,
      kinetics: { model: 'surface_limited', halfTime_s: 3.4, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 1.0, params: { initialShape: 'powder', erosionRate: 0.18 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.2, params: { startColor: '#f8fafc', endColor: '#0d9488', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#0d9488',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Bột CuO màu đen tan dần không sủi bọt, từng dải màu xanh ngọc bích lan tỏa từ đáy tạo thành dung dịch CuCl₂ trong suốt.',
      observation_en: 'Black CuO powder dissolves silently as vivid emerald-teal plumes rise into a clear CuCl2 solution.',
      why_vi: 'Oxit bazơ CuO phản ứng với axit HCl tạo muối đồng(II) clorua màu xanh lục lam và nước.',
      why_en: 'Basic copper(II) oxide reacts with HCl forming soluble emerald-blue CuCl2(aq) and water.',
    },
    confidence: 1.0,
  },

  // 17. CuO + H2SO4 -> CuSO4 + H2O
  {
    schema: 'chemdex.program/1',
    id: 'cuo_h2so4_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CuO(s) + H2SO4(aq) -> CuSO4(aq) + H2O(l)',
      ionic: 'CuO(s) + 2H+(aq) -> Cu(2+)(aq) + H2O(l)',
      species: [
        { formula: 'CuO', role: 'reactant', coeff: 1, phase: 's', colorHex: '#1e293b' },
        { formula: 'H2SO4', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CuSO4', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0284c7' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -63.8,
      kinetics: { model: 'surface_limited', halfTime_s: 3.5, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 1.0, params: { initialShape: 'powder', erosionRate: 0.18 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.2, params: { startColor: '#f8fafc', endColor: '#0284c7', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#0284c7',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Bột đen CuO tan dần, làn màu xanh lam tươi lan từ đáy lên tạo dung dịch CuSO₄ màu xanh lam đặc trưng.',
      observation_en: 'Black CuO dissolves smoothly, releasing vivid azure-blue plumes that color the solution royal blue.',
      why_vi: 'CuO phản ứng với H₂SO₄ loãng tạo muối CuSO₄ chứa phức [Cu(H₂O)₆]²⁺ màu xanh lam và nước.',
      why_en: 'Copper(II) oxide dissolves in dilute sulfuric acid yielding royal blue aqueous CuSO4 and water.',
    },
    confidence: 1.0,
  },

  // 18. Fe2O3 + 6HCl -> 2FeCl3 + 3H2O
  {
    schema: 'chemdex.program/1',
    id: 'fe2o3_hcl_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe2O3(s) + 6HCl(aq) -> 2FeCl3(aq) + 3H2O(l)',
      ionic: 'Fe2O3(s) + 6H+(aq) -> 2Fe(3+)(aq) + 3H2O(l)',
      species: [
        { formula: 'Fe2O3', role: 'reactant', coeff: 1, phase: 's', colorHex: '#991b1b' },
        { formula: 'HCl', role: 'reactant', coeff: 6, phase: 'aq' },
        { formula: 'FeCl3', role: 'product', coeff: 2, phase: 'aq', colorHex: '#d97706' },
        { formula: 'H2O', role: 'product', coeff: 3, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -130.3,
      kinetics: { model: 'surface_limited', halfTime_s: 4.0, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 0.95, params: { initialShape: 'powder', erosionRate: 0.16 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.2, params: { startColor: '#f8fafc', endColor: '#d97706', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#d97706',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Bột sắt(III) oxit màu đỏ nâu tan dần, dung dịch chuyển sang màu vàng hổ phách đặc trưng của FeCl₃ (không sinh khí).',
      observation_en: 'Rust-red Fe2O3 powder dissolves into an amber-yellow FeCl3 solution without gas bubbles.',
      why_vi: 'Oxit sắt(III) tác dụng với axit HCl tạo muối sắt(III) clorua tan màu vàng nâu và nước.',
      why_en: 'Iron(III) oxide dissolves in HCl producing amber aqueous FeCl3 and water.',
    },
    confidence: 1.0,
  },

  // 19. Fe2O3 + 3H2SO4 -> Fe2(SO4)3 + 3H2O
  {
    schema: 'chemdex.program/1',
    id: 'fe2o3_h2so4_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe2O3(s) + 3H2SO4(aq) -> Fe2(SO4)3(aq) + 3H2O(l)',
      ionic: 'Fe2O3(s) + 6H+(aq) -> 2Fe(3+)(aq) + 3H2O(l)',
      species: [
        { formula: 'Fe2O3', role: 'reactant', coeff: 1, phase: 's', colorHex: '#991b1b' },
        { formula: 'H2SO4', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'Fe2(SO4)3', role: 'product', coeff: 1, phase: 'aq', colorHex: '#fde68a' },
        { formula: 'H2O', role: 'product', coeff: 3, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -130.3,
      kinetics: { model: 'surface_limited', halfTime_s: 4.2, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 0.95, params: { initialShape: 'powder', erosionRate: 0.16 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.05, params: { startColor: '#f8fafc', endColor: '#fde68a', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#fde68a',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Bột đỏ nâu Fe₂O₃ tan dần tạo dung dịch màu vàng nhạt của muối Fe₂(SO₄)₃.',
      observation_en: 'Red-brown Fe2O3 dissolves smoothly into a pale yellow Fe2(SO4)3 solution.',
      why_vi: 'Fe₂O₃ phản ứng với H₂SO₄ loãng tạo muối sắt(III) sunfat và nước.',
      why_en: 'Iron(III) oxide reacts with dilute sulfuric acid forming pale yellow aqueous Fe2(SO4)3.',
    },
    confidence: 1.0,
  },

  // 20. MgO + 2HCl -> MgCl2 + H2O
  {
    schema: 'chemdex.program/1',
    id: 'mgo_hcl',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'MgO(s) + 2HCl(aq) -> MgCl2(aq) + H2O(l)',
      ionic: 'MgO(s) + 2H+(aq) -> Mg(2+)(aq) + H2O(l)',
      species: [
        { formula: 'MgO', role: 'reactant', coeff: 1, phase: 's', colorHex: '#f8fafc' },
        { formula: 'HCl', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'MgCl2', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -151.1,
      kinetics: { model: 'surface_limited', halfTime_s: 2.8, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.9], intensity: 1.0, params: { initialShape: 'powder', erosionRate: 0.22 } },
        { id: 'schlieren', atom: 'schlierenStreaks', anchor: 'bulk', window: [0.1, 0.9], intensity: 0.65, params: { intensity: 0.65, streakScale: 0.14, lifespan_s: 3.0 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Bột MgO trắng tan hết tạo dung dịch trong suốt không màu kèm gợn khúc xạ tỏa nhiệt nhẹ.',
      observation_en: 'White MgO powder dissolves smoothly into a clear colorless MgCl2 solution with subtle thermal Schlieren.',
      why_vi: 'Oxit bazơ MgO bị axit HCl hòa tan tạo muối MgCl₂ tan và nước.',
      why_en: 'Basic magnesium oxide neutralizes HCl to form soluble MgCl2 and water.',
    },
    confidence: 1.0,
  },

  // 21. Cu(OH)2 + 2HCl -> CuCl2 + 2H2O
  {
    schema: 'chemdex.program/1',
    id: 'cuoh2_hcl_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Cu(OH)2(s) + 2HCl(aq) -> CuCl2(aq) + 2H2O(l)',
      ionic: 'Cu(OH)2(s) + 2H+(aq) -> Cu(2+)(aq) + 2H2O(l)',
      species: [
        { formula: 'Cu(OH)2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#38bdf8' },
        { formula: 'HCl', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'CuCl2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0d9488' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -56.5,
      kinetics: { model: 'surface_limited', halfTime_s: 2.2, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.88], intensity: 1.1, params: { initialShape: 'powder', erosionRate: 0.25 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.08, 0.92], intensity: 1.15, params: { startColor: '#e0f2fe', endColor: '#0d9488', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#0d9488',
        liquidOpacity: 0.95,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa xanh lam nhạt Cu(OH)₂ tan nhanh thành dung dịch màu xanh ngọc trong suốt của CuCl₂.',
      observation_en: 'Pale blue Cu(OH)2 dissolves rapidly into a crystal-clear emerald-teal CuCl2 solution.',
      why_vi: 'Phản ứng trung hòa giữa bazơ không tan Cu(OH)₂ và axit HCl tạo muối tan và nước.',
      why_en: 'Insoluble Cu(OH)2 neutralizes HCl completely into clear aqueous CuCl2 and water.',
    },
    confidence: 1.0,
  },

  // 22. Cu(OH)2 + H2SO4 -> CuSO4 + 2H2O
  {
    schema: 'chemdex.program/1',
    id: 'cuoh2_h2so4_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Cu(OH)2(s) + H2SO4(aq) -> CuSO4(aq) + 2H2O(l)',
      ionic: 'Cu(OH)2(s) + 2H+(aq) -> Cu(2+)(aq) + 2H2O(l)',
      species: [
        { formula: 'Cu(OH)2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#38bdf8' },
        { formula: 'H2SO4', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CuSO4', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0284c7' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -56.5,
      kinetics: { model: 'surface_limited', halfTime_s: 2.2, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.88], intensity: 1.1, params: { initialShape: 'powder', erosionRate: 0.25 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.08, 0.92], intensity: 1.15, params: { startColor: '#e0f2fe', endColor: '#0284c7', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#0284c7',
        liquidOpacity: 0.95,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa Cu(OH)₂ tan ngay tạo dung dịch màu xanh lam trong suốt của đồng(II) sunfat.',
      observation_en: 'Cu(OH)2 dissolves cleanly into a bright royal-blue CuSO4 solution.',
      why_vi: 'Axit H₂SO₄ trung hòa bazơ không tan Cu(OH)₂ tạo dung dịch muối CuSO₄ tan và nước.',
      why_en: 'Sulfuric acid neutralizes Cu(OH)2 to yield clear blue CuSO4(aq) and water.',
    },
    confidence: 1.0,
  },

  // 23. Al(OH)3 + 3HCl -> AlCl3 + 3H2O
  {
    schema: 'chemdex.program/1',
    id: 'aloh3_hcl_dissolve',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Al(OH)3(s) + 3HCl(aq) -> AlCl3(aq) + 3H2O(l)',
      ionic: 'Al(OH)3(s) + 3H+(aq) -> Al(3+)(aq) + 3H2O(l)',
      species: [
        { formula: 'Al(OH)3', role: 'reactant', coeff: 1, phase: 's', colorHex: '#f8fafc' },
        { formula: 'HCl', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'AlCl3', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2O', role: 'product', coeff: 3, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -112.5,
      kinetics: { model: 'surface_limited', halfTime_s: 2.2, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.88], intensity: 1.05, params: { initialShape: 'powder', erosionRate: 0.24 } },
        { id: 'schlieren', atom: 'schlierenStreaks', anchor: 'bulk', window: [0.08, 0.9], intensity: 0.55, params: { intensity: 0.55, streakScale: 0.15, lifespan_s: 3.0 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa keo trắng Al(OH)₃ tan hoàn toàn trong axit HCl tạo dung dịch AlCl₃ trong suốt không màu.',
      observation_en: 'Gelatinous white Al(OH)3 dissolves completely in HCl forming a clear colorless AlCl3 solution.',
      why_vi: 'Al(OH)₃ là hiđroxit lưỡng tính, thể hiện tính bazơ khi tan trong axit mạnh như HCl.',
      why_en: 'Amphoteric Al(OH)3 acts as a base in HCl, dissolving cleanly to Al3+(aq) and water.',
    },
    confidence: 1.0,
  },

  // =========================================================================
  // C. METALS + DILUTE ACIDS, AMPHOTERIC BASES & ORGANIC ACIDS (9 programs)
  // =========================================================================

  // 24. Fe + H2SO4(dil) -> FeSO4 + H2
  {
    schema: 'chemdex.program/1',
    id: 'fe_h2so4_dil',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(s) + H2SO4(aq) -> FeSO4(aq) + H2(g)',
      ionic: 'Fe(s) + 2H+(aq) -> Fe(2+)(aq) + H2(g)',
      species: [
        { formula: 'Fe', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'H2SO4 (dil)', role: 'reactant', coeff: 1, phase: 'aq', hazards: ['GHS05_corrosive'] },
        { formula: 'FeSO4', role: 'product', coeff: 1, phase: 'aq', colorHex: '#d1fae5' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -89.1,
      kinetics: { model: 'surface_limited', halfTime_s: 4.0 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.04, 0.92], intensity: 0.95, params: { bubbleRate: 34, meanRadius_mm: 1.0, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 0.75, params: { initialShape: 'nail', erosionRate: 0.1 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.15, 0.95], intensity: 0.85, params: { startColor: '#f8fafc', endColor: '#d1fae5', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#d1fae5',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Sắt tan từ từ, sủi bọt khí H₂ không màu đều đặn và dung dịch chuyển dần sang xanh lục rất nhạt của FeSO₄.',
      observation_en: 'Iron dissolves steadily with fine colorless H2 bubbles while the solution turns faint pale green.',
      why_vi: 'H₂SO₄ loãng oxi hóa sắt lên số oxi hóa +2 (FeSO₄) và giải phóng khí hiđro.',
      why_en: 'Dilute sulfuric acid oxidizes iron to Fe(II) sulfate while liberating hydrogen gas.',
    },
    confidence: 1.0,
  },

  // 25. Mg + H2SO4(dil) -> MgSO4 + H2
  {
    schema: 'chemdex.program/1',
    id: 'mg_h2so4_dil',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Mg(s) + H2SO4(aq) -> MgSO4(aq) + H2(g)',
      ionic: 'Mg(s) + 2H+(aq) -> Mg(2+)(aq) + H2(g)',
      species: [
        { formula: 'Mg', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'H2SO4 (dil)', role: 'reactant', coeff: 1, phase: 'aq', hazards: ['GHS05_corrosive'] },
        { formula: 'MgSO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -466.9,
      kinetics: { model: 'surface_limited', halfTime_s: 2.0 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0, 0.9], intensity: 1.45, params: { bubbleRate: 68, meanRadius_mm: 1.2, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0, 0.88], intensity: 1.3, params: { initialShape: 'ribbon', erosionRate: 0.28 } },
        { id: 'schlieren', atom: 'schlierenStreaks', anchor: 'bulk', window: [0.05, 0.85], intensity: 0.75, params: { intensity: 0.75, streakScale: 0.14, lifespan_s: 3.0 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.01,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Magie tan rất nhanh kèm sủi bọt khí H₂ dày đặc và tỏa nhiệt mạnh, thu được dung dịch MgSO₄ không màu.',
      observation_en: 'Magnesium dissolves rapidly with intense H2 effervescence and strong heat release into clear MgSO4(aq).',
      why_vi: 'Magie đứng đầu nhóm kim loại phổ thông hoạt động mạnh với axit loãng, phản ứng tỏa nhiệt lớn.',
      why_en: 'Magnesium reacts vigorously and exothermically with dilute H2SO4 releasing abundant hydrogen gas.',
    },
    confidence: 1.0,
  },

  // 26. 2Al + 3H2SO4(dil) -> Al2(SO4)3 + 3H2
  {
    schema: 'chemdex.program/1',
    id: 'al_h2so4_dil',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Al(s) + 3H2SO4(aq) -> Al2(SO4)3(aq) + 3H2(g)',
      ionic: '2Al(s) + 6H+(aq) -> 2Al(3+)(aq) + 3H2(g)',
      species: [
        { formula: 'Al', role: 'reactant', coeff: 2, phase: 's' },
        { formula: 'H2SO4 (dil)', role: 'reactant', coeff: 3, phase: 'aq', hazards: ['GHS05_corrosive'] },
        { formula: 'Al2(SO4)3', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 3, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -1062.0,
      kinetics: { model: 'induction_then_fast', halfTime_s: 3.0, induction_s: 1.4 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.16, 0.92], intensity: 1.35, params: { bubbleRate: 60, meanRadius_mm: 1.3, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.16, 0.92], intensity: 1.15, params: { initialShape: 'foil', erosionRate: 0.22 } },
        { id: 'steam', atom: 'hotSteamPlume', anchor: 'rim', window: [0.35, 0.9], intensity: 0.55, params: { intensity: 0.55 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.02,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Ban đầu phản ứng chậm do lớp màng Al₂O₃, sau đó bùng phát sủi bọt H₂ mãnh liệt và tỏa nhiệt tạo dung dịch Al₂(SO₄)₃ trong suốt.',
      observation_en: 'After a short oxide-film induction period, H2 effervescence surges vigorously as aluminum dissolves.',
      why_vi: 'Khi màng oxit bảo vệ Al₂O₃ bị axit phá vỡ, nhôm phản ứng rất mạnh với H₂SO₄ loãng.',
      why_en: 'Once H2SO4 dissolves the thin Al2O3 film, bare aluminum reacts briskly evolving 1.5 mol H2 per mol Al.',
    },
    confidence: 1.0,
  },

  // 27. Fe + 4HNO3(dil) -> Fe(NO3)3 + NO + 2H2O
  {
    schema: 'chemdex.program/1',
    id: 'fe_hno3_dil',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(s) + 4HNO3(aq) -> Fe(NO3)3(aq) + NO(g) + 2H2O(l)',
      ionic: 'Fe(s) + 4H+(aq) + NO3-(aq) -> Fe(3+)(aq) + NO(g) + 2H2O(l)',
      species: [
        { formula: 'Fe', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'HNO3 (dil)', role: 'reactant', coeff: 4, phase: 'aq', hazards: ['GHS05_corrosive', 'GHS03_oxidizer'] },
        { formula: 'Fe(NO3)3', role: 'product', coeff: 1, phase: 'aq', colorHex: '#f59e0b' },
        { formula: 'NO', role: 'product', coeff: 1, phase: 'g' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -324.9,
      kinetics: { model: 'surface_limited', halfTime_s: 3.2 },
      hazards: ['GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.04, 0.9], intensity: 1.15, params: { bubbleRate: 44, meanRadius_mm: 1.3, gasSpecies: 'NO' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.04, 0.9], intensity: 1.0, params: { initialShape: 'nail', erosionRate: 0.16 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.95], intensity: 1.15, params: { startColor: '#f8fafc', endColor: '#f59e0b', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#f59e0b',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [{ species: 'NO', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Sắt tan mạnh, sủi bọt khí NO không màu (hóa nâu đỏ nhẹ tại miệng bình khi gặp O₂ không khí) và dung dịch chuyển sang màu vàng hổ phách của Fe(NO₃)₃.',
      observation_en: 'Iron dissolves briskly with colorless NO bubbles (browning at the rim in air) as the solution turns amber Fe(NO3)3.',
      why_vi: 'HNO₃ loãng oxi hóa sắt lên mức +3 cao nhất và khử N⁺⁵ xuống khí NO.',
      why_en: 'Dilute nitric acid oxidizes iron to Fe(III) while nitrate is reduced to nitric oxide (NO).',
    },
    confidence: 1.0,
  },

  // 28. Zn + 2NaOH + 2H2O -> Na2[Zn(OH)4] + H2 (Amphoteric zinc in strong alkali!)
  {
    schema: 'chemdex.program/1',
    id: 'zn_naoh_h2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Zn(s) + 2NaOH(aq) + 2H2O(l) -> Na2[Zn(OH)4](aq) + H2(g)',
      ionic: 'Zn(s) + 2OH-(aq) + 2H2O(l) -> [Zn(OH)4](2-)(aq) + H2(g)',
      species: [
        { formula: 'Zn', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'NaOH', role: 'reactant', coeff: 2, phase: 'aq', hazards: ['GHS05_corrosive'] },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'Na2[Zn(OH)4]', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'surface_limited', halfTime_s: 4.5 },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.06, 0.92], intensity: 0.9, params: { bubbleRate: 28, meanRadius_mm: 1.0, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.08, 0.92], intensity: 0.8, params: { initialShape: 'granule', erosionRate: 0.12 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.02,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Kẽm tan dần trong dung dịch kiềm mạnh NaOH kèm bọt khí H₂ mịn thoát ra liên tục tạo dung dịch phức zincat không màu.',
      observation_en: 'Zinc dissolves gradually in NaOH solution with fine H2 bubbles forming a clear colorless zincate solution.',
      why_vi: 'Tương tự nhôm, kẽm tan trong dung dịch kiềm mạnh tạo phức tan [Zn(OH)₄]²⁻ và giải phóng khí H₂.',
      why_en: 'Like aluminum, zinc dissolves in strong alkali to form soluble tetrahydroxozincate(II) and hydrogen gas.',
    },
    confidence: 1.0,
  },

  // 29. Mg + 2CH3COOH -> (CH3COO)2Mg + H2
  {
    schema: 'chemdex.program/1',
    id: 'ch3cooh_mg',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Mg(s) + 2CH3COOH(aq) -> (CH3COO)2Mg(aq) + H2(g)',
      species: [
        { formula: 'Mg', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'CH3COOH', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: '(CH3COO)2Mg', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -467.4,
      kinetics: { model: 'surface_limited', halfTime_s: 3.4 },
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.02, 0.92], intensity: 1.1, params: { bubbleRate: 42, meanRadius_mm: 1.1, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.04, 0.9], intensity: 0.95, params: { initialShape: 'ribbon', erosionRate: 0.16 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Dải magie sủi bọt khí H₂ đều đặn trong axit axetic (chậm hơn so với HCl cùng nồng độ do axit yếu).',
      observation_en: 'Magnesium ribbon effervesces steadily in acetic acid (visibly gentler than in strong HCl).',
      why_vi: 'Axit axetic là axit hữu cơ yếu nhưng vẫn tác dụng với kim loại hoạt động tạo muối axetat và khí H₂.',
      why_en: 'Acetic acid is a weak organic acid that still reacts cleanly with active metals to liberate H2.',
    },
    confidence: 1.0,
  },

  // 30. Zn + 2CH3COOH -> (CH3COO)2Zn + H2
  {
    schema: 'chemdex.program/1',
    id: 'ch3cooh_zn',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Zn(s) + 2CH3COOH(aq) -> (CH3COO)2Zn(aq) + H2(g)',
      species: [
        { formula: 'Zn', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'CH3COOH', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: '(CH3COO)2Zn', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -154.4,
      kinetics: { model: 'surface_limited', halfTime_s: 4.5 },
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.04, 0.92], intensity: 0.85, params: { bubbleRate: 26, meanRadius_mm: 1.0, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.92], intensity: 0.75, params: { initialShape: 'granule', erosionRate: 0.1 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Bọt khí H₂ nhỏ li ti bám quanh hạt kẽm và nổi lên đều đặn trong dung dịch axit axetic.',
      observation_en: 'Fine hydrogen micro-bubbles nucleate across the zinc granules and rise gently through acetic acid.',
      why_vi: 'Kẽm phản ứng từ từ với axit hữu cơ yếu CH₃COOH giải phóng khí H₂ và tạo muối kẽm axetat tan.',
      why_en: 'Zinc reacts gently with weak acetic acid yielding aqueous zinc acetate and hydrogen gas.',
    },
    confidence: 1.0,
  },

  // 31. Cu(OH)2 + 2CH3COOH -> (CH3COO)2Cu + 2H2O
  {
    schema: 'chemdex.program/1',
    id: 'ch3cooh_cuoh2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Cu(OH)2(s) + 2CH3COOH(aq) -> (CH3COO)2Cu(aq) + 2H2O(l)',
      species: [
        { formula: 'Cu(OH)2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#38bdf8' },
        { formula: 'CH3COOH', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: '(CH3COO)2Cu', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0284c7' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -57.0,
      kinetics: { model: 'surface_limited', halfTime_s: 2.8, stirSensitivity: 0.8 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.9], intensity: 1.0, params: { initialShape: 'powder', erosionRate: 0.2 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.1, 0.92], intensity: 1.1, params: { startColor: '#e0f2fe', endColor: '#0284c7', opticalPath_cm: 4.5 } },
      ],
      after: {
        liquidColor: '#0284c7',
        liquidOpacity: 0.95,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa Cu(OH)₂ xanh nhạt tan dần trong axit axetic tạo dung dịch màu xanh lam đặc trưng của đồng(II) axetat.',
      observation_en: 'Pale blue Cu(OH)2 dissolves smoothly in acetic acid forming a clear blue-teal copper(II) acetate solution.',
      why_vi: 'Axit cacboxylic CH₃COOH hòa tan được bazơ không tan Cu(OH)₂ tạo muối tan và nước.',
      why_en: 'Carboxylic acids neutralize Cu(OH)2 cleanly into soluble copper(II) acetate and water.',
    },
    confidence: 1.0,
  },

  // 32. CH3COOH + KOH -> CH3COOK + H2O
  {
    schema: 'chemdex.program/1',
    id: 'ch3cooh_koh',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CH3COOH(aq) + KOH(aq) -> CH3COOK(aq) + H2O(l)',
      ionic: 'CH3COOH(aq) + OH-(aq) -> CH3COO-(aq) + H2O(l)',
      species: [
        { formula: 'CH3COOH', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'KOH', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CH3COOK', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -56.1,
      kinetics: { model: 'instant', halfTime_s: 0.4 },
    },
    visual: {
      duration_s: 4.5,
      timeline: [
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.7], intensity: 0.6, params: { speed: 1.1 } },
        { id: 'schlieren', atom: 'schlierenStreaks', anchor: 'bulk', window: [0, 0.8], intensity: 0.6, params: { intensity: 0.6, streakScale: 0.14, lifespan_s: 2.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Hai dung dịch không màu trung hòa ngay lập tức, tỏa nhiệt nhẹ kèm gợn khúc xạ Schlieren tạo muối CH₃COOK tan.',
      observation_en: 'Colorless neutralization proceeds immediately with gentle warming and refractive Schlieren streaks.',
      why_vi: 'Phản ứng trung hòa giữa axit yếu CH₃COOH và kiềm mạnh KOH tạo dung dịch đệm/muối có pH > 7 tại điểm tương đương.',
      why_en: 'Acetic acid is neutralized by KOH forming aqueous potassium acetate whose hydrolysis yields slightly basic pH.',
    },
    confidence: 1.0,
  },

  // =========================================================================
  // D. ICONIC ANALYTICAL, REDOX & THERMAL DEMONSTRATIONS (11 programs)
  // =========================================================================

  // 33. CuSO4 + BaCl2 -> BaSO4(s) + CuCl2(aq) (White precipitate INSIDE blue solution!)
  {
    schema: 'chemdex.program/1',
    id: 'cuso4_bacl2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CuSO4(aq) + BaCl2(aq) -> BaSO4(s) + CuCl2(aq)',
      ionic: 'Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)',
      species: [
        { formula: 'CuSO4', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#0284c7' },
        { formula: 'BaCl2', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'BaSO4', role: 'product', coeff: 1, phase: 's', colorHex: '#ffffff' },
        { formula: 'CuCl2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#0ea5e9' },
      ],
      deltaH_kJ_per_mol: -26.3,
      kinetics: { model: 'instant', halfTime_s: 0.35 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.55], intensity: 1.3, params: { morphology: 'fine_powder', color: '#ffffff', nucleationRate: 45 } },
        { id: 'turb', atom: 'turbidityRise', anchor: 'bulk', window: [0, 0.45], intensity: 0.9, params: { targetTurbidity: 0.82 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.35, 1.0], intensity: 0.85, params: { stokesRadius_um: 1.5, sedimentColor: '#ffffff', bedHeight_mm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.78,
        precipitate: { substance: 'BaSO4', morphology: 'fine_powder', color: '#ffffff', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Xuất hiện ngay kết tủa trắng mịn BaSO₄ lơ lửng trong nền dung dịch vẫn giữ màu xanh lam tươi của ion Cu²⁺.',
      observation_en: 'Dense snow-white BaSO4 precipitates instantly while the supernatant remains vivid azure-blue from Cu2+.',
      why_vi: 'Ion Ba²⁺ kết hợp SO₄²⁻ tạo kết tủa trắng bền BaSO₄, còn ion Cu²⁺ vẫn ở lại trong dung dịch.',
      why_en: 'Ba2+ precipitates SO4(2-) as insoluble white BaSO4 while Cu2+ stays dissolved as blue CuCl2(aq).',
    },
    confidence: 1.0,
  },

  // 34. AgNO3 + HCl -> AgCl(s) + HNO3
  {
    schema: 'chemdex.program/1',
    id: 'agno3_hcl',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'AgNO3(aq) + HCl(aq) -> AgCl(s) + HNO3(aq)',
      ionic: 'Ag+(aq) + Cl-(aq) -> AgCl(s)',
      species: [
        { formula: 'AgNO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'HCl', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'AgCl', role: 'product', coeff: 1, phase: 's', colorHex: '#ffffff' },
        { formula: 'HNO3', role: 'product', coeff: 1, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -65.4,
      kinetics: { model: 'instant', halfTime_s: 0.3 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.5], intensity: 1.35, params: { morphology: 'curd', color: '#ffffff', nucleationRate: 50 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.3, 1.0], intensity: 0.9, params: { stokesRadius_um: 1.8, sedimentColor: '#f8fafc', bedHeight_mm: 5.0 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.8,
        precipitate: { substance: 'AgCl', morphology: 'curd', color: '#ffffff', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Lập tức tạo kết tủa trắng vón đặc trưng của AgCl không tan trong axit HNO₃.',
      observation_en: 'Instant curdy white AgCl precipitate forms, insoluble in the resulting nitric acid.',
      why_vi: 'Phản ứng đặc trưng nhận biết axit HCl và gốc clorua Cl⁻ bằng dung dịch AgNO₃.',
      why_en: 'Classic qualitative test for chloride ions: Ag+ and Cl- form insoluble curdy white AgCl.',
    },
    confidence: 1.0,
  },

  // 35. 3AgNO3 + FeCl3 -> 3AgCl(s) + Fe(NO3)3
  {
    schema: 'chemdex.program/1',
    id: 'agno3_fecl3',
    provenance: 'handcrafted',
    chemistry: {
      equation: '3AgNO3(aq) + FeCl3(aq) -> 3AgCl(s) + Fe(NO3)3(aq)',
      ionic: 'Ag+(aq) + Cl-(aq) -> AgCl(s)',
      species: [
        { formula: 'AgNO3', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'FeCl3', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#d97706' },
        { formula: 'AgCl', role: 'product', coeff: 3, phase: 's', colorHex: '#ffffff' },
        { formula: 'Fe(NO3)3', role: 'product', coeff: 1, phase: 'aq', colorHex: '#fef3c7' },
      ],
      deltaH_kJ_per_mol: -196.2,
      kinetics: { model: 'instant', halfTime_s: 0.35 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.55], intensity: 1.3, params: { morphology: 'curd', color: '#ffffff', nucleationRate: 48 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.3, 1.0], intensity: 0.9, params: { stokesRadius_um: 1.8, sedimentColor: '#f8fafc', bedHeight_mm: 5.0 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.78,
        precipitate: { substance: 'AgCl', morphology: 'curd', color: '#ffffff', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa trắng vón AgCl xuất hiện dày đặc trong dung dịch ánh vàng nhạt của Fe(NO₃)₃.',
      observation_en: 'Dense curdy white AgCl precipitates inside the pale amber Fe(NO3)3 supernatant.',
      why_vi: 'Mỗi mol FeCl₃ cung cấp 3 mol ion Cl⁻ kết tủa với Ag⁺ tạo AgCl trắng.',
      why_en: 'Three chloride ions per FeCl3 precipitate rapidly with Ag+ as curdy white AgCl.',
    },
    confidence: 1.0,
  },

  // 36. FeCl3 + 3NH3 + 3H2O -> Fe(OH)3(s) + 3NH4Cl
  {
    schema: 'chemdex.program/1',
    id: 'fecl3_nh3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'FeCl3(aq) + 3NH3(aq) + 3H2O(l) -> Fe(OH)3(s) + 3NH4Cl(aq)',
      ionic: 'Fe(3+)(aq) + 3NH3(aq) + 3H2O(l) -> Fe(OH)3(s) + 3NH4+(aq)',
      species: [
        { formula: 'FeCl3', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#d97706' },
        { formula: 'NH3', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 3, phase: 'l' },
        { formula: 'Fe(OH)3', role: 'product', coeff: 1, phase: 's', colorHex: '#92400e' },
        { formula: 'NH4Cl', role: 'product', coeff: 3, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -73.5,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.6], intensity: 1.3, params: { morphology: 'floc', color: '#92400e', nucleationRate: 42 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.3, 1.0], intensity: 0.85, params: { stokesRadius_um: 1.2, sedimentColor: '#7c2d12', bedHeight_mm: 5.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.92,
        turbidity: 0.78,
        precipitate: { substance: 'Fe(OH)3', morphology: 'floc', color: '#92400e', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Xuất hiện kết tủa bông màu nâu đỏ đặc trưng của Fe(OH)₃ không tan trong dung dịch NH₃ dư.',
      observation_en: 'Rust-red flocculent Fe(OH)3 precipitates immediately and does not redissolve in excess ammonia.',
      why_vi: 'Dung dịch NH₃ có tính bazơ yếu tạo OH⁻ kết tủa hoàn toàn Fe³⁺ thành Fe(OH)₃ nâu đỏ.',
      why_en: 'Aqueous ammonia supplies OH- that precipitates Fe3+ as insoluble rust-red Fe(OH)3 flocs.',
    },
    confidence: 1.0,
  },

  // 37. AlCl3 + 3NH3 + 3H2O -> Al(OH)3(s) + 3NH4Cl (Does NOT redissolve in excess NH3!)
  {
    schema: 'chemdex.program/1',
    id: 'alcl3_nh3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'AlCl3(aq) + 3NH3(aq) + 3H2O(l) -> Al(OH)3(s) + 3NH4Cl(aq)',
      ionic: 'Al(3+)(aq) + 3NH3(aq) + 3H2O(l) -> Al(OH)3(s) + 3NH4+(aq)',
      species: [
        { formula: 'AlCl3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'NH3', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 3, phase: 'l' },
        { formula: 'Al(OH)3', role: 'product', coeff: 1, phase: 's', colorHex: '#f8fafc' },
        { formula: 'NH4Cl', role: 'product', coeff: 3, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -44.0,
      kinetics: { model: 'instant', halfTime_s: 0.5 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.6], intensity: 1.25, params: { morphology: 'gel', color: '#f8fafc', nucleationRate: 36 } },
        { id: 'tyndall', atom: 'tyndallBeam', anchor: 'bulk', window: [0.1, 0.95], intensity: 0.65, params: { scatterColor: '#e2e8f0' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.92,
        turbidity: 0.72,
        precipitate: { substance: 'Al(OH)3', morphology: 'gel', color: '#f8fafc', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Tạo kết tủa keo trắng Al(OH)₃ bền vững, KHÔNG bị hòa tan ngay cả khi thêm dư dung dịch NH₃ (khác với NaOH!).',
      observation_en: 'Gelatinous white Al(OH)3 forms and remains precipitated even with excess NH3 (unlike NaOH).',
      why_vi: 'NH₃ là bazơ yếu, nồng độ OH⁻ không đủ lớn để hòa tan hiđroxit lưỡng tính Al(OH)₃ (kinh điển Hóa 12).',
      why_en: 'Aqueous ammonia is too weak a base to convert Al(OH)3 into aluminate, making it the classic lab prep for Al(OH)3.',
    },
    confidence: 1.0,
  },

  // 38. I2 + Starch -> Deep Sapphire-Indigo Complex (Iconic test for Starch / Iodine!)
  {
    schema: 'chemdex.program/1',
    id: 'i2_starch',
    provenance: 'handcrafted',
    chemistry: {
      representation: 'indicator',
      equation: 'I2(aq) + Starch(aq) <-> [I2·Starch](aq)',
      species: [
        { formula: 'I2', role: 'spectator', coeff: 1, phase: 'aq', colorHex: '#b45309' },
        { formula: 'Starch', role: 'spectator', coeff: 1, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.75], intensity: 1.5, params: { startColor: '#b45309', endColor: '#1e1b4b', opticalPath_cm: 5.0 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.85], intensity: 0.85, params: { speed: 1.2 } },
      ],
      after: {
        liquidColor: '#1e1b4b',
        liquidOpacity: 0.97,
        turbidity: 0.08,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch lập tức chuyển sang màu xanh tím đậm cực kỳ sắc nét (phản ứng nhận biết hồ tinh bột kinh điển).',
      observation_en: 'The solution flashes instantaneously to an intense royal blue-black (classic starch-iodine test).',
      why_vi: 'Chuỗi polyiodide I₃⁻/I₅⁻ chui vào trong cấu trúc xoắn ốc của amylozơ tạo phức hấp thụ ánh sáng màu xanh tím thẫm.',
      why_en: 'Polyiodide chains slip inside the helical amylose cavity of starch, forming a charge-transfer blue-black complex.',
    },
    confidence: 1.0,
  },

  // 39. 2KClO3(s) --(MnO2, heat)--> 2KCl(s) + 3O2(g)
  {
    schema: 'chemdex.program/1',
    id: 'kclo3_decomp',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2KClO3(s) -> 2KCl(s) + 3O2(g)',
      species: [
        { formula: 'KClO3', role: 'reactant', coeff: 2, phase: 's', colorHex: '#f8fafc', hazards: ['GHS03_oxidizer'] },
        { formula: 'MnO2', role: 'catalyst', coeff: 1, phase: 's', colorHex: '#27272a' },
        { formula: 'KCl', role: 'product', coeff: 2, phase: 's', colorHex: '#f1f5f9' },
        { formula: 'O2', role: 'product', coeff: 3, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -89.4,
      kinetics: { model: 'heat_activated', halfTime_s: 3.5 },
      conditions: { activation: 'warming', minTemp_c: 180, catalyst: 'MnO2', activationNote_vi: 'Đun nóng trên đèn cồn (≥ 180 °C) với xúc tác MnO₂.' },
      hazards: ['GHS03_oxidizer'],
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.1, 0.92], intensity: 1.3, params: { bubbleRate: 55, meanRadius_mm: 1.4, gasSpecies: 'O2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.1, 0.92], intensity: 0.75, params: { initialShape: 'crystal', erosionRate: 0.14 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.05,
        gasesOffgassed: [{ species: 'O2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Khi đun nóng có xúc tác MnO₂, tinh thể KClO₃ nóng chảy và phân hủy mạnh giải phóng khí oxi O₂ không màu.',
      observation_en: 'On heating with MnO2 catalyst, KClO3 melts and decomposes briskly liberating pure oxygen gas.',
      why_vi: 'Xúc tác MnO₂ hạ thấp nhiệt độ nhiệt phân KClO₃ từ ~400 °C xuống ~180–200 °C (điều chế O₂ trong PTN Hóa 8/10).',
      why_en: 'MnO2 lowers the thermal decomposition threshold of KClO3 dramatically, providing steady laboratory oxygen.',
    },
    confidence: 1.0,
  },

  // 40. (NH4)2Cr2O7(s) --(heat)--> Cr2O3(s) + N2(g) + 4H2O(g) ("Chemical Volcano / Núi Lửa Hóa Học")
  {
    schema: 'chemdex.program/1',
    id: 'nh42cr2o7_volcano',
    provenance: 'handcrafted',
    chemistry: {
      equation: '(NH4)2Cr2O7(s) -> Cr2O3(s) + N2(g) + 4H2O(g)',
      species: [
        { formula: '(NH4)2Cr2O7', role: 'reactant', coeff: 1, phase: 's', colorHex: '#ea580c', hazards: ['GHS03_oxidizer', 'GHS06_toxic'] },
        { formula: 'Cr2O3', role: 'product', coeff: 1, phase: 's', colorHex: '#14532d' },
        { formula: 'N2', role: 'product', coeff: 1, phase: 'g' },
        { formula: 'H2O', role: 'product', coeff: 4, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -429.1,
      kinetics: { model: 'heat_activated', halfTime_s: 3.0 },
      conditions: { activation: 'warming', minTemp_c: 180, activationNote_vi: 'Đun nóng tinh thể màu cam (≥ 180 °C) để kích hoạt phản ứng núi lửa.' },
      hazards: ['GHS03_oxidizer', 'GHS06_toxic', 'GHS08_health_hazard'],
    },
    visual: {
      duration_s: 9.0,
      timeline: [
        { id: 'flame', atom: 'flameCone', anchor: 'flame', window: [0.08, 0.85], intensity: 1.4, params: { color: '#f97316', intensity: 1.4, height: 0.48 } },
        { id: 'sparks', atom: 'pyrotechnicSparks', anchor: 'flame', window: [0.06, 0.88], intensity: 1.5, params: { sparkColor: '#fb923c', sparkCount: 60, speed: 3.8 } },
        { id: 'steam', atom: 'hotSteamPlume', anchor: 'rim', window: [0.1, 0.95], intensity: 1.2, params: { intensity: 1.2 } },
        { id: 'ash', atom: 'precipitateNucleation', anchor: 'bottom', window: [0.15, 0.95], intensity: 1.4, params: { morphology: 'granular', color: '#14532d', nucleationRate: 45 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.0,
        precipitate: { substance: 'Cr2O3', morphology: 'granular', color: '#14532d', mass_g: 'fromLedger' },
        gasesOffgassed: [
          { species: 'N2', mol: 'fromLedger', escaped: true },
          { species: 'H2O', mol: 'fromLedger', escaped: true },
        ],
      },
    },
    explain: {
      observation_vi: 'Tinh thể cam rực bùng lên tia lửa cam như miệng núi lửa phun trào, phun khí N₂, hơi nước và nở phồng thành đống tro xốp Cr₂O₃ màu xanh rêu đậm!',
      observation_en: 'Orange crystals erupt like a miniature volcano with bright orange sparks, steam, N2 gas, and fluffy dark-green Cr2O3 ash!',
      why_vi: 'Phản ứng tự oxi hóa - khử nội phân tử cực kỳ tỏa nhiệt: ion NH₄⁺ khử Cr(VI) thành Cr₂O₃ xanh lục và khí N₂.',
      why_en: 'Intramolecular exothermic redox: ammonium reduces dichromate Cr(VI) into voluminous dark-green Cr2O3, N2, and steam.',
    },
    confidence: 1.0,
  },

  // 41. 2KMnO4 + 5Na2SO3 + 3H2SO4 -> K2SO4 + 2MnSO4 + 5Na2SO4 + 3H2O
  {
    schema: 'chemdex.program/1',
    id: 'kmno4_na2so3_h2so4',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2KMnO4(aq) + 5Na2SO3(aq) + 3H2SO4(aq) -> K2SO4(aq) + 2MnSO4(aq) + 5Na2SO4(aq) + 3H2O(l)',
      ionic: '2MnO4-(aq) + 5SO3(2-)(aq) + 6H+(aq) -> 2Mn(2+)(aq) + 5SO4(2-)(aq) + 3H2O(l)',
      species: [
        { formula: 'KMnO4', role: 'reactant', coeff: 2, phase: 'aq', colorHex: '#7e22ce' },
        { formula: 'Na2SO3', role: 'reactant', coeff: 5, phase: 'aq' },
        { formula: 'H2SO4', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'K2SO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'MnSO4', role: 'product', coeff: 2, phase: 'aq', colorHex: '#fdf2f8' },
        { formula: 'Na2SO4', role: 'product', coeff: 5, phase: 'aq' },
        { formula: 'H2O', role: 'product', coeff: 3, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -1584.9,
      kinetics: { model: 'instant', halfTime_s: 0.5 },
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.72], intensity: 1.5, params: { startColor: '#7e22ce', endColor: '#fdf2f8', opticalPath_cm: 5.0 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.8], intensity: 0.9, params: { speed: 1.3 } },
      ],
      after: {
        liquidColor: '#fdf2f8',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Màu tím đậm của KMnO₄ biến mất gần như tức thì thành dung dịch trong suốt không màu (khác với phản ứng oxalat có giai đoạn cảm ứng).',
      observation_en: 'Deep purple KMnO4 bleaches nearly instantaneously into a crystal-clear solution.',
      why_vi: 'Ion SO₃²⁻ có tính khử mạnh khử nhanh MnO₄⁻ thành Mn²⁺ không màu trong môi trường axit H₂SO₄.',
      why_en: 'Sulfite reduces permanganate rapidly to colorless Mn2+ in acidic solution.',
    },
    confidence: 1.0,
  },

  // 42. Na2CO3 + Ca(OH)2 -> CaCO3(s) + 2NaOH
  {
    schema: 'chemdex.program/1',
    id: 'na2co3_caoh2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Na2CO3(aq) + Ca(OH)2(aq) -> CaCO3(s) + 2NaOH(aq)',
      ionic: 'Ca(2+)(aq) + CO3(2-)(aq) -> CaCO3(s)',
      species: [
        { formula: 'Na2CO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'Ca(OH)2', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CaCO3', role: 'product', coeff: 1, phase: 's', colorHex: '#ffffff' },
        { formula: 'NaOH', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: 13.2,
      kinetics: { model: 'instant', halfTime_s: 0.4 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.55], intensity: 1.25, params: { morphology: 'fine_powder', color: '#ffffff', nucleationRate: 42 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.35, 1.0], intensity: 0.85, params: { stokesRadius_um: 1.4, sedimentColor: '#ffffff', bedHeight_mm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.78,
        precipitate: { substance: 'CaCO3', morphology: 'fine_powder', color: '#ffffff', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch hóa trắng đục ngay lập tức do tạo kết tủa mịn CaCO₃ và dung dịch kiềm NaOH.',
      observation_en: 'Immediate milky white CaCO3 precipitates cleanly leaving alkaline NaOH(aq).',
      why_vi: 'Phản ứng xút hóa kinh điển: ion Ca²⁺ và CO₃²⁻ tạo kết tủa CaCO₃ trắng mịn.',
      why_en: 'Classic causticization reaction: Ca2+ precipitates CO3(2-) as fine white CaCO3.',
    },
    confidence: 1.0,
  },

  // 43. Na2CO3 + H2SO4 -> Na2SO4 + H2O + CO2
  {
    schema: 'chemdex.program/1',
    id: 'na2co3_h2so4',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Na2CO3(aq) + H2SO4(aq) -> Na2SO4(aq) + H2O(l) + CO2(g)',
      ionic: 'CO3(2-)(aq) + 2H+(aq) -> H2O(l) + CO2(g)',
      species: [
        { formula: 'Na2CO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'H2SO4', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'Na2SO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
        { formula: 'CO2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -2.2,
      kinetics: { model: 'instant', halfTime_s: 0.8 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bulk', window: [0, 0.85], intensity: 1.4, params: { bubbleRate: 64, meanRadius_mm: 1.6, gasSpecies: 'CO2' } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.72], intensity: 0.9, params: { speed: 1.3 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [{ species: 'CO2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Sủi bọt khí CO₂ không màu cực mạnh ngay khi hai dung dịch tiếp xúc nhau.',
      observation_en: 'Vigorous colorless CO2 effervescence erupts immediately on mixing.',
      why_vi: 'Axit mạnh H₂SO₄ đẩy axit yếu không bền H₂CO₃ phân hủy ngay thành H₂O và khí CO₂.',
      why_en: 'Strong H2SO4 protonates carbonate into unstable H2CO3 which decomposes instantly into H2O and CO2.',
    },
    confidence: 1.0,
  },

  // =========================================================================
  // E. GDPT 2018 ORGANIC CHEMISTRY IN FREE SANDBOX (12 programs)
  // =========================================================================

  // 44. Glucose + Tollens (C6H12O6 + 2AgNO3 + 3NH3 + H2O -> C6H11O7NH4 + 2Ag + 2NH4NO3)
  {
    schema: 'chemdex.program/1',
    id: 'glucose_tollens_mirror',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'C6H12O6(aq) + 2AgNO3(aq) + 3NH3(aq) + H2O(l) -> C6H11O7NH4(aq) + 2Ag(s) + 2NH4NO3(aq)',
      species: [
        { formula: 'C6H12O6', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'AgNO3', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'NH3', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'C6H11O7NH4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Ag', role: 'product', coeff: 2, phase: 's', colorHex: '#f1f5f9' },
        { formula: 'NH4NO3', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'heat_activated', halfTime_s: 3.8 },
      conditions: { activation: 'warming', minTemp_c: 55, activationNote_vi: 'Đun nóng nhẹ (55–70 °C) để lớp gương bạc bám sáng bóng lên thành bình.' },
    },
    visual: {
      duration_s: 9.0,
      timeline: [
        { id: 'mirror', atom: 'metallicMirrorDeposit', anchor: 'wall', window: [0.15, 0.96], intensity: 1.4, params: { metalColor: '#f1f5f9', coverage: 0.92 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bulk', window: [0.2, 0.95], intensity: 0.85, params: { color: '#ffffff' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.08,
        precipitate: { substance: 'Ag', morphology: 'metallic_film', color: '#f1f5f9', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Khi đun ấm nhẹ, một lớp bạc kim loại sáng loáng như gương phủ kín mặt trong thành ống nghiệm/cốc thủy tinh!',
      observation_en: 'On gentle warming, a gleaming chrome-like metallic silver mirror coats the inner glass wall!',
      why_vi: 'Nhóm chức -CHO của glucozơ khử phức bạc amoniac [Ag(NH₃)₂]⁺ thành bạc kim loại bám đều lên thành thủy tinh (Hóa 12).',
      why_en: 'Glucose reduces ammoniacal silver(I) (Tollens reagent) into a smooth reflective metallic silver mirror.',
    },
    confidence: 1.0,
  },

  // 45. Acetaldehyde + Tollens (CH3CHO + 2AgNO3 + 3NH3 + H2O -> CH3COONH4 + 2Ag + 2NH4NO3)
  {
    schema: 'chemdex.program/1',
    id: 'ch3cho_tollens_mirror',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CH3CHO(aq) + 2AgNO3(aq) + 3NH3(aq) + H2O(l) -> CH3COONH4(aq) + 2Ag(s) + 2NH4NO3(aq)',
      species: [
        { formula: 'CH3CHO', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'AgNO3', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'NH3', role: 'reactant', coeff: 3, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'CH3COONH4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Ag', role: 'product', coeff: 2, phase: 's', colorHex: '#f1f5f9' },
        { formula: 'NH4NO3', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'heat_activated', halfTime_s: 3.2 },
      conditions: { activation: 'warming', minTemp_c: 50, activationNote_vi: 'Đun nóng nhẹ (50–65 °C) tạo lớp gương bạc sáng bóng.' },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'mirror', atom: 'metallicMirrorDeposit', anchor: 'wall', window: [0.12, 0.95], intensity: 1.45, params: { metalColor: '#f1f5f9', coverage: 0.94 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bulk', window: [0.18, 0.95], intensity: 0.9, params: { color: '#ffffff' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.06,
        precipitate: { substance: 'Ag', morphology: 'metallic_film', color: '#f1f5f9', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Lớp bạc sáng bóng như gương phủ nhanh lên mặt trong thành thủy tinh khi đun nhẹ dung dịch anđehit axetic với AgNO₃/NH₃.',
      observation_en: 'Acetaldehyde plates a brilliant reflective silver mirror onto the warmed inner glass wall.',
      why_vi: 'Phản ứng đặc trưng nhận biết anđehit (Hóa 11 GDPT 2018): CH₃CHO bị oxi hóa thành amoni axetat và giải phóng 2 mol Ag.',
      why_en: 'Classic Tollens test for aldehydes: acetaldehyde reduces 2 equivalents of Ag+ to a bright metallic silver mirror.',
    },
    confidence: 1.0,
  },

  // 46. Formaldehyde + Tollens (HCHO + 4AgNO3 + 6NH3 + 2H2O -> (NH4)2CO3 + 4Ag + 4NH4NO3)
  {
    schema: 'chemdex.program/1',
    id: 'hcho_tollens_mirror',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'HCHO(aq) + 4AgNO3(aq) + 6NH3(aq) + 2H2O(l) -> (NH4)2CO3(aq) + 4Ag(s) + 4NH4NO3(aq)',
      species: [
        { formula: 'HCHO', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'AgNO3', role: 'reactant', coeff: 4, phase: 'aq' },
        { formula: 'NH3', role: 'reactant', coeff: 6, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: '(NH4)2CO3', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'Ag', role: 'product', coeff: 4, phase: 's', colorHex: '#f1f5f9' },
        { formula: 'NH4NO3', role: 'product', coeff: 4, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'heat_activated', halfTime_s: 2.8 },
      conditions: { activation: 'warming', minTemp_c: 45, activationNote_vi: 'Đun nóng nhẹ (≥ 45 °C): 1 mol HCHO tạo tới 4 mol Ag!' },
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'mirror', atom: 'metallicMirrorDeposit', anchor: 'wall', window: [0.1, 0.95], intensity: 1.5, params: { metalColor: '#f8fafc', coverage: 0.96 } },
        { id: 'glint', atom: 'crystalGlitter', anchor: 'bulk', window: [0.15, 0.95], intensity: 1.0, params: { color: '#ffffff' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.06,
        precipitate: { substance: 'Ag', morphology: 'metallic_film', color: '#f8fafc', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Lớp gương bạc cực dày và sáng bóng hình thành nhanh chóng trên thành thủy tinh (tỉ lệ đặc biệt 1 HCHO : 4 Ag).',
      observation_en: 'An exceptionally bright, dense silver mirror forms rapidly (unique 1 HCHO : 4 Ag stoichiometry).',
      why_vi: 'HCHO có 2 nguyên tử H đính trực tiếp vào nhóm carbonyl nên bị oxi hóa hoàn toàn đến muối cacbonat, cho 4 mol Ag.',
      why_en: 'Formaldehyde is oxidized all the way to ammonium carbonate, releasing 4 moles of silver per mole of HCHO.',
    },
    confidence: 1.0,
  },

  // 47. 2C6H12O6 + Cu(OH)2 -> (C6H11O6)2Cu + 2H2O (Deep royal-blue polyalcohol complex!)
  {
    schema: 'chemdex.program/1',
    id: 'glucose_cuoh2_complex',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2C6H12O6(aq) + Cu(OH)2(s) -> (C6H11O6)2Cu(aq) + 2H2O(l)',
      species: [
        { formula: 'C6H12O6', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'Cu(OH)2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#38bdf8' },
        { formula: '(C6H11O6)2Cu', role: 'product', coeff: 1, phase: 'aq', colorHex: '#1d4ed8' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'surface_limited', halfTime_s: 2.4, stirSensitivity: 0.85 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.88], intensity: 1.05, params: { initialShape: 'powder', erosionRate: 0.24 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.08, 0.92], intensity: 1.4, params: { startColor: '#e0f2fe', endColor: '#1d4ed8', opticalPath_cm: 5.0 } },
      ],
      after: {
        liquidColor: '#1d4ed8',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa xanh nhạt Cu(OH)₂ bị hòa tan hoàn toàn tạo dung dịch phức đồng–glucozơ màu xanh lam thẫm tuyệt đẹp ở nhiệt độ thường!',
      observation_en: 'Pale blue Cu(OH)2 dissolves smoothly into an intensely vivid royal-sapphire blue copper-glucose complex!',
      why_vi: 'Glucozơ có nhiều nhóm -OH liền kề nên hòa tan Cu(OH)₂ tạo phức chất tan màu xanh lam đậm (Hóa 12).',
      why_en: 'Adjacent hydroxyl groups on glucose chelate Cu(II), dissolving Cu(OH)2 into a deep royal-blue complex.',
    },
    confidence: 1.0,
  },

  // 48. 2C3H5(OH)3 + Cu(OH)2 -> (C3H7O3)2Cu + 2H2O (Glycerol + Cu(OH)2 - Iconic Hóa 11!)
  {
    schema: 'chemdex.program/1',
    id: 'glycerol_cuoh2_complex',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2C3H5(OH)3(l) + Cu(OH)2(s) -> (C3H7O3)2Cu(aq) + 2H2O(l)',
      species: [
        { formula: 'C3H5(OH)3', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'Cu(OH)2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#38bdf8' },
        { formula: '(C3H7O3)2Cu', role: 'product', coeff: 1, phase: 'aq', colorHex: '#1e3a8a' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'surface_limited', halfTime_s: 2.2, stirSensitivity: 0.85 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.88], intensity: 1.1, params: { initialShape: 'powder', erosionRate: 0.25 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.08, 0.92], intensity: 1.45, params: { startColor: '#e0f2fe', endColor: '#1e3a8a', opticalPath_cm: 5.0 } },
      ],
      after: {
        liquidColor: '#1e3a8a',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kết tủa Cu(OH)₂ tan nhanh tạo dung dịch phức đồng(II) glixerat màu xanh lam thẫm trong suốt (phản ứng nhận biết ancol đa chức Hóa 11).',
      observation_en: 'Cu(OH)2 dissolves rapidly into a deep sapphire-blue copper(II) glycerate complex solution.',
      why_vi: 'Glixerol có 3 nhóm -OH liền kề tạo phức càng cua bền với ion Cu²⁺, phân biệt với ancol đơn chức như etanol.',
      why_en: 'Vicinal hydroxyl groups on glycerol chelate Cu(II) cleanly, distinguishing polyols from monohydric alcohols.',
    },
    confidence: 1.0,
  },

  // 49. 2C12H22O11 + Cu(OH)2 -> (C12H21O11)2Cu + 2H2O (Sucrose + Cu(OH)2!)
  {
    schema: 'chemdex.program/1',
    id: 'saccharose_cuoh2_complex',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2C12H22O11(aq) + Cu(OH)2(s) -> (C12H21O11)2Cu(aq) + 2H2O(l)',
      species: [
        { formula: 'C12H22O11', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'Cu(OH)2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#38bdf8' },
        { formula: '(C12H21O11)2Cu', role: 'product', coeff: 1, phase: 'aq', colorHex: '#1d4ed8' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'surface_limited', halfTime_s: 2.5, stirSensitivity: 0.85 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.88], intensity: 1.05, params: { initialShape: 'powder', erosionRate: 0.22 } },
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.08, 0.92], intensity: 1.4, params: { startColor: '#e0f2fe', endColor: '#1d4ed8', opticalPath_cm: 5.0 } },
      ],
      after: {
        liquidColor: '#1d4ed8',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch saccarozơ hòa tan hoàn toàn kết tủa Cu(OH)₂ tạo phức chất màu xanh lam thẫm trong suốt.',
      observation_en: 'Sucrose dissolves pale-blue Cu(OH)2 into a clear deep-blue copper-saccharate complex.',
      why_vi: 'Phân tử saccarozơ có nhiều nhóm -OH liền kề tạo phức xanh lam với Cu(OH)₂ (nhưng không có nhóm -CHO nên không tráng bạc).',
      why_en: 'Sucrose contains vicinal hydroxyl groups that chelate Cu(II) without reducing it.',
    },
    confidence: 1.0,
  },

  // 50. 2C2H5OH + 2Na -> 2C2H5ONa + H2 (Ethanol + Na - calmer than Na + H2O!)
  {
    schema: 'chemdex.program/1',
    id: 'ethanol_na_sandbox',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2C2H5OH(l) + 2Na(s) -> 2C2H5ONa(aq) + H2(g)',
      species: [
        { formula: 'C2H5OH', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'Na', role: 'reactant', coeff: 2, phase: 's' },
        { formula: 'C2H5ONa', role: 'product', coeff: 2, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'surface_limited', halfTime_s: 3.6 },
      hazards: ['GHS02_flammable'],
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.02, 0.92], intensity: 0.9, params: { bubbleRate: 30, meanRadius_mm: 1.1, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.04, 0.92], intensity: 0.85, params: { initialShape: 'pellet', erosionRate: 0.14 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Mẩu natri chìm trong etanol (khối lượng riêng Na > C₂H₅OH), sủi bọt khí H₂ êm dịu đều đặn và không bốc cháy như với nước.',
      observation_en: 'Sodium sinks in ethanol (denser than alcohol) and releases a steady, calm stream of H2 bubbles without igniting.',
      why_vi: 'Nguyên tử H linh động trong nhóm -OH của ancol bị Na thế tạo natri etylat C₂H₅ONa và khí H₂.',
      why_en: 'Sodium displaces the hydroxyl hydrogen of ethanol gently, yielding sodium ethoxide and H2 gas.',
    },
    confidence: 1.0,
  },

  // 51. CH3COOH + C2H5OH --(H2SO4 conc, heat)--> CH3COOC2H5 + H2O (Esterification!)
  {
    schema: 'chemdex.program/1',
    id: 'esterification_ethyl_acetate_sandbox',
    provenance: 'handcrafted',
    chemistry: {
      representation: 'equilibrium',
      equation: 'CH3COOH(l) + C2H5OH(l) <-> CH3COOC2H5(l) + H2O(l)',
      species: [
        { formula: 'CH3COOH', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'C2H5OH', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'H2SO4 (conc)', role: 'catalyst', coeff: 1, phase: 'l', hazards: ['GHS05_corrosive'] },
        { formula: 'CH3COOC2H5', role: 'product', coeff: 1, phase: 'l', colorHex: '#fef9c3' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -1.1,
      kinetics: { model: 'heat_activated', halfTime_s: 4.5 },
      conditions: { activation: 'warming', minTemp_c: 65, catalyst: 'H2SO4', activationNote_vi: 'Đun nóng (≥ 65 °C) có xúc tác H₂SO₄ đặc để tạo lớp este nổi trên mặt.' },
    },
    visual: {
      duration_s: 9.0,
      timeline: [
        { id: 'split', atom: 'liquidPhaseSplit', anchor: 'bulk', window: [0.22, 0.95], intensity: 1.15, params: { upperColor: '#fef9c3', lowerColor: '#f8fafc', splitRatio: 0.28 } },
        { id: 'schlieren', atom: 'schlierenStreaks', anchor: 'bulk', window: [0.05, 0.85], intensity: 0.75, params: { intensity: 0.75, streakScale: 0.14, lifespan_s: 3.5 } },
      ],
      after: {
        liquidColor: '#fefce8',
        liquidOpacity: 0.94,
        turbidity: 0.06,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Khi đun nóng với xúc tác H₂SO₄ đặc, xuất hiện lớp chất lỏng etyl axetat không tan, nhẹ hơn nổi lên trên mặt thoáng có mùi thơm dịu (Hóa 12).',
      observation_en: 'Warming with concentrated H2SO4 catalyst produces a buoyant, shimmering upper layer of fruity ethyl acetate.',
      why_vi: 'Phản ứng este hóa thuận nghịch giữa axit axetic và etanol; H₂SO₄ đặc vừa làm xúc tác vừa hút nước tăng hiệu suất.',
      why_en: 'Fischer esterification yields immiscible ethyl acetate that separates as a light upper organic layer.',
    },
    confidence: 1.0,
  },

  // 52. C6H5OH + 3Br2 -> C6H2Br3OH(s) + 3HBr (Phenol + Bromine water - Hóa 11!)
  {
    schema: 'chemdex.program/1',
    id: 'phenol_br2_sandbox',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'C6H5OH(aq) + 3Br2(aq) -> C6H2Br3OH(s) + 3HBr(aq)',
      species: [
        { formula: 'C6H5OH', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'Br2', role: 'reactant', coeff: 3, phase: 'aq', colorHex: '#ea580c' },
        { formula: 'C6H2Br3OH', role: 'product', coeff: 1, phase: 's', colorHex: '#ffffff' },
        { formula: 'HBr', role: 'product', coeff: 3, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.55], intensity: 1.35, params: { startColor: '#ea580c', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0.04, 0.65], intensity: 1.35, params: { morphology: 'curd', color: '#ffffff', nucleationRate: 46 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.35, 1.0], intensity: 0.85, params: { stokesRadius_um: 1.5, sedimentColor: '#ffffff', bedHeight_mm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.82,
        precipitate: { substance: 'C6H2Br3OH', morphology: 'curd', color: '#ffffff', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Nước brom màu nâu cam bị mất màu ngay lập tức và xuất hiện kết tủa trắng mịn 2,4,6-tribromphenol cực rõ nét!',
      observation_en: 'Orange bromine water decolorizes instantly while snow-white 2,4,6-tribromophenol precipitates abundantly!',
      why_vi: 'Nhóm -OH hoạt hóa mạnh vòng benzen ở vị trí ortho/para khiến phenol thế dễ dàng cả 3 nguyên tử Br mà không cần xúc tác.',
      why_en: 'The activating -OH group directs rapid trisubstitution of the aromatic ring by aqueous Br2.',
    },
    confidence: 1.0,
  },

  // 53. Br2 + 2KI -> 2KBr + I2 (Halogen oxidation series Br2 > I2!)
  {
    schema: 'chemdex.program/1',
    id: 'br2_ki',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Br2(aq) + 2KI(aq) -> 2KBr(aq) + I2(aq)',
      ionic: 'Br2(aq) + 2I-(aq) -> 2Br-(aq) + I2(aq)',
      species: [
        { formula: 'Br2', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#ea580c' },
        { formula: 'KI', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'KBr', role: 'product', coeff: 2, phase: 'aq' },
        { formula: 'I2', role: 'product', coeff: 1, phase: 'aq', colorHex: '#92400e' },
      ],
      deltaH_kJ_per_mol: -106.2,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.72], intensity: 1.3, params: { startColor: '#fb923c', endColor: '#92400e', opticalPath_cm: 4.5 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.8], intensity: 0.85, params: { speed: 1.2 } },
      ],
      after: {
        liquidColor: '#92400e',
        liquidOpacity: 0.95,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch chuyển nhanh sang màu vàng nâu sẫm đặc trưng của iot I₂ sinh ra (nếu có hồ tinh bột sẽ hóa xanh tím ngay).',
      observation_en: 'The solution deepens quickly to rich amber-brown iodine (turns indigo-blue if starch is present).',
      why_vi: 'Brom có tính oxi hóa mạnh hơn iot nên đẩy được I₂ ra khỏi dung dịch muối KI (Hóa 10 GDPT 2018).',
      why_en: 'Bromine is a stronger oxidizer than iodine and displaces I2 from aqueous potassium iodide.',
    },
    confidence: 1.0,
  },

  // 54. Br2 + Na2SO3 + H2O -> 2HBr + Na2SO4
  {
    schema: 'chemdex.program/1',
    id: 'br2_na2so3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Br2(aq) + Na2SO3(aq) + H2O(l) -> 2HBr(aq) + Na2SO4(aq)',
      ionic: 'Br2(aq) + SO3(2-)(aq) + H2O(l) -> 2Br-(aq) + SO4(2-)(aq) + 2H+(aq)',
      species: [
        { formula: 'Br2', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#ea580c' },
        { formula: 'Na2SO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'HBr', role: 'product', coeff: 2, phase: 'aq' },
        { formula: 'Na2SO4', role: 'product', coeff: 1, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -227.2,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.7], intensity: 1.35, params: { startColor: '#ea580c', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.75], intensity: 0.85, params: { speed: 1.2 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch nước brom màu nâu cam bị mất màu hoàn toàn thành dung dịch trong suốt.',
      observation_en: 'Orange-brown bromine water decolorizes completely to a clear colorless solution.',
      why_vi: 'Nước brom oxi hóa nhanh ion sunfit SO₃²⁻ thành sunfat SO₄²⁻ và bị khử về ion Br⁻ không màu.',
      why_en: 'Aqueous bromine oxidizes sulfite to sulfate cleanly while being reduced to colorless bromide.',
    },
    confidence: 1.0,
  },

  // 55. C6H12O6 + Br2 + H2O -> C6H12O7 + 2HBr (Glucose + Bromine water - Hóa 12!)
  {
    schema: 'chemdex.program/1',
    id: 'glucose_br2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'C6H12O6(aq) + Br2(aq) + H2O(l) -> C6H12O7(aq) + 2HBr(aq)',
      species: [
        { formula: 'C6H12O6', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'Br2', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#ea580c' },
        { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'C6H12O7', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'HBr', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'first_order', halfTime_s: 2.6 },
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.05, 0.9], intensity: 1.25, params: { startColor: '#ea580c', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.85], intensity: 0.7, params: { speed: 1.0 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch nước brom màu nâu cam nhạt dần rồi mất màu hoàn toàn thành trong suốt (phân biệt glucozơ với fructozơ!).',
      observation_en: 'Orange-brown bromine water gradually fades to completely colorless (distinguishing glucose from fructose!).',
      why_vi: 'Nhóm chức anđehit -CHO của glucozơ bị nước brom oxi hóa thành axit gluconic C₆H₁₂O₇ (Hóa 12 GDPT 2018).',
      why_en: 'Bromine water selectively oxidizes the aldehyde group of glucose to gluconic acid while decolorizing.',
    },
    confidence: 1.0,
  },

  // =========================================================================
  // F. GAS DELIVERY & BUBBLING REACTIONS (8 programs for pressurized gas cylinders)
  // =========================================================================

  // 56. Cl2(g) + 2NaOH(aq) -> NaCl(aq) + NaClO(aq) + H2O(l) (Nước Javen)
  {
    schema: 'chemdex.program/1',
    id: 'cl2_naoh',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Cl2(g) + 2NaOH(aq) -> NaCl(aq) + NaClO(aq) + H2O(l)',
      ionic: 'Cl2(g) + 2OH-(aq) -> Cl-(aq) + ClO-(aq) + H2O(l)',
      species: [
        { formula: 'Cl2', role: 'reactant', coeff: 1, phase: 'g', colorHex: '#bef264', hazards: ['GHS03_oxidizer', 'GHS06_toxic'] },
        { formula: 'NaOH', role: 'reactant', coeff: 2, phase: 'aq', hazards: ['GHS05_corrosive'] },
        { formula: 'NaCl', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'NaClO', role: 'product', coeff: 1, phase: 'aq', colorHex: '#fefce8' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
      hazards: ['GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.7], intensity: 1.0, params: { startColor: '#f8fafc', endColor: '#fefce8', opticalPath_cm: 4.5 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.8], intensity: 0.9, params: { speed: 1.4, color: '#fef9c3' } },
      ],
      after: {
        liquidColor: '#fefce8',
        liquidOpacity: 0.96,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Khí clo màu vàng lục bị hấp thụ nhanh vào dung dịch NaOH, tạo dung dịch nước Javen ánh vàng nhạt có tính tẩy màu mạnh.',
      observation_en: 'Yellow-green chlorine gas absorbs rapidly into aqueous NaOH, forming pale-straw bleach (Javel water).',
      why_vi: 'Clo tự oxi hóa – khử trong dung dịch kiềm loãng ở nhiệt độ thường tạo hỗn hợp muối NaCl và NaClO (Hóa 10 GDPT 2018).',
      why_en: 'Chlorine disproportionates in cold dilute NaOH to form chloride and hypochlorite (bleach).',
    },
    confidence: 1.0,
  },

  // 57. H2S(g) + CuSO4(aq) -> CuS(s) + H2SO4(aq) (Black CuS precipitate)
  {
    schema: 'chemdex.program/1',
    id: 'h2s_cuso4',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'H2S(g) + CuSO4(aq) -> CuS(s) + H2SO4(aq)',
      ionic: 'H2S(g) + Cu(2+)(aq) -> CuS(s) + 2H+(aq)',
      species: [
        { formula: 'H2S', role: 'reactant', coeff: 1, phase: 'g', hazards: ['GHS02_flammable', 'GHS06_toxic'] },
        { formula: 'CuSO4', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#0284c7' },
        { formula: 'CuS', role: 'product', coeff: 1, phase: 's', colorHex: '#18181b' },
        { formula: 'H2SO4', role: 'product', coeff: 1, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.35 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.55], intensity: 1.4, params: { morphology: 'amorphous_black', color: '#18181b', nucleationRate: 52 } },
        { id: 'turb', atom: 'turbidityRise', anchor: 'bulk', window: [0, 0.5], intensity: 0.95, params: { targetTurbidity: 0.88 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.32, 1.0], intensity: 0.9, params: { stokesRadius_um: 2.2, sedimentColor: '#18181b', bedHeight_mm: 4.8 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.84,
        precipitate: { substance: 'CuS', morphology: 'amorphous_black', color: '#18181b', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sục khí H₂S vào dung dịch CuSO₄ xanh lam lập tức xuất hiện kết tủa đen đặc CuS không tan trong axit mạnh.',
      observation_en: 'Bubbling H2S into blue CuSO4 immediately precipitates dense jet-black CuS insoluble in strong mineral acids.',
      why_vi: 'Tích số tan của CuS cực nhỏ (Ksp ≈ 10⁻³⁶), cho phép axit yếu H₂S đẩy được axit mạnh H₂SO₄.',
      why_en: 'CuS has an extraordinarily small Ksp (~10^-36), driving complete precipitation even in acidic media.',
    },
    confidence: 1.0,
  },

  // 58. H2S(g) + Pb(NO3)2(aq) -> PbS(s) + 2HNO3(aq) (Black PbS test)
  {
    schema: 'chemdex.program/1',
    id: 'h2s_pbno32',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'H2S(g) + Pb(NO3)2(aq) -> PbS(s) + 2HNO3(aq)',
      ionic: 'H2S(g) + Pb(2+)(aq) -> PbS(s) + 2H+(aq)',
      species: [
        { formula: 'H2S', role: 'reactant', coeff: 1, phase: 'g', hazards: ['GHS02_flammable', 'GHS06_toxic'] },
        { formula: 'Pb(NO3)2', role: 'reactant', coeff: 1, phase: 'aq', hazards: ['GHS06_toxic'] },
        { formula: 'PbS', role: 'product', coeff: 1, phase: 's', colorHex: '#18181b' },
        { formula: 'HNO3', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.3 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.5], intensity: 1.45, params: { morphology: 'amorphous_black', color: '#18181b', nucleationRate: 56 } },
        { id: 'turb', atom: 'turbidityRise', anchor: 'bulk', window: [0, 0.45], intensity: 0.96, params: { targetTurbidity: 0.9 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.3, 1.0], intensity: 0.9, params: { stokesRadius_um: 2.4, sedimentColor: '#18181b', bedHeight_mm: 5.2 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.86,
        precipitate: { substance: 'PbS', morphology: 'amorphous_black', color: '#18181b', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch Pb(NO₃)₂ trong suốt lập tức hóa đen kịt do tạo kết tủa PbS rất bền (phản ứng đặc trưng nhận biết H₂S).',
      observation_en: 'Clear Pb(NO3)2 turns jet-black instantly as insoluble lead(II) sulfide PbS precipitates.',
      why_vi: 'PbS có tích số tan rất nhỏ, được dùng làm thuốc thử nhạy nhận biết khí H₂S trong phòng thí nghiệm.',
      why_en: 'Lead(II) ions selectively bind sulfide from H2S to form jet-black PbS even in dilute nitric acid.',
    },
    confidence: 1.0,
  },

  // 59. H2S(g) + 2AgNO3(aq) -> Ag2S(s) + 2HNO3(aq) (Black Ag2S precipitate)
  {
    schema: 'chemdex.program/1',
    id: 'h2s_agno3',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'H2S(g) + 2AgNO3(aq) -> Ag2S(s) + 2HNO3(aq)',
      ionic: 'H2S(g) + 2Ag+(aq) -> Ag2S(s) + 2H+(aq)',
      species: [
        { formula: 'H2S', role: 'reactant', coeff: 1, phase: 'g', hazards: ['GHS02_flammable', 'GHS06_toxic'] },
        { formula: 'AgNO3', role: 'reactant', coeff: 2, phase: 'aq', hazards: ['GHS03_oxidizer', 'GHS05_corrosive'] },
        { formula: 'Ag2S', role: 'product', coeff: 1, phase: 's', colorHex: '#27272a' },
        { formula: 'HNO3', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.3 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.5], intensity: 1.4, params: { morphology: 'amorphous_black', color: '#27272a', nucleationRate: 52 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.3, 1.0], intensity: 0.88, params: { stokesRadius_um: 2.1, sedimentColor: '#27272a', bedHeight_mm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.82,
        precipitate: { substance: 'Ag2S', morphology: 'amorphous_black', color: '#27272a', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sục H₂S qua dung dịch AgNO₃ tạo ngay kết tủa đen sẫm Ag₂S (cùng bản chất làm đen đồ trang sức bạc khi gặp khí H₂S).',
      observation_en: 'Bubbling H2S through clear AgNO3 produces dense dark-black Ag2S precipitate.',
      why_vi: 'Ag₂S là một trong các muối sunfua khó tan nhất (Ksp ≈ 10⁻⁵⁰), hình thành ngay khi Ag⁺ gặp H₂S.',
      why_en: 'Silver sulfide Ag2S has an extremely tiny solubility product, precipitating immediately from AgNO3.',
    },
    confidence: 1.0,
  },

  // 60. SO2(g) + Br2(aq) + 2H2O(l) -> H2SO4(aq) + 2HBr(aq) (SO2 decolorizes Br2)
  {
    schema: 'chemdex.program/1',
    id: 'so2_br2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'SO2(g) + Br2(aq) + 2H2O(l) -> H2SO4(aq) + 2HBr(aq)',
      ionic: 'SO2(g) + Br2(aq) + 2H2O(l) -> SO4(2-)(aq) + 2Br-(aq) + 4H+(aq)',
      species: [
        { formula: 'SO2', role: 'reactant', coeff: 1, phase: 'g', hazards: ['GHS06_toxic'] },
        { formula: 'Br2', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#ea580c', hazards: ['GHS05_corrosive', 'GHS06_toxic'] },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'H2SO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'HBr', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
      hazards: ['GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.65], intensity: 1.35, params: { startColor: '#ea580c', endColor: '#f8fafc', opticalPath_cm: 4.5 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.75], intensity: 0.9, params: { speed: 1.4, color: '#f8fafc' } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sục khí SO₂ vào nước brom làm màu nâu cam biến mất rất nhanh, dung dịch trở nên trong suốt hoàn toàn.',
      observation_en: 'Bubbling SO2 rapidly decolorizes orange-brown bromine water to a crystal-clear acidic solution.',
      why_vi: 'SO₂ thể hiện tính khử, bị nước brom oxi hóa từ S(+4) lên S(+6) trong H₂SO₄ (phân biệt SO₂ với CO₂!).',
      why_en: 'Reducing gas SO2 is oxidized to H2SO4 by bromine water, cleanly distinguishing SO2 from CO2.',
    },
    confidence: 1.0,
  },

  // 61. 5SO2(g) + 2KMnO4(aq) + 2H2O(l) -> K2SO4(aq) + 2MnSO4(aq) + 2H2SO4(aq)
  {
    schema: 'chemdex.program/1',
    id: 'so2_kmno4',
    provenance: 'handcrafted',
    chemistry: {
      equation: '5SO2(g) + 2KMnO4(aq) + 2H2O(l) -> K2SO4(aq) + 2MnSO4(aq) + 2H2SO4(aq)',
      ionic: '5SO2(g) + 2MnO4-(aq) + 2H2O(l) -> 5SO4(2-)(aq) + 2Mn(2+)(aq) + 4H+(aq)',
      species: [
        { formula: 'SO2', role: 'reactant', coeff: 5, phase: 'g', hazards: ['GHS06_toxic'] },
        { formula: 'KMnO4', role: 'reactant', coeff: 2, phase: 'aq', colorHex: '#7e22ce', hazards: ['GHS03_oxidizer'] },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'K2SO4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'MnSO4', role: 'product', coeff: 2, phase: 'aq' },
        { formula: 'H2SO4', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.55 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 6.0,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0, 0.72], intensity: 1.4, params: { startColor: '#7e22ce', endColor: '#fdf2f8', opticalPath_cm: 4.5 } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'bulk', window: [0, 0.8], intensity: 0.95, params: { speed: 1.5, color: '#fdf2f8' } },
      ],
      after: {
        liquidColor: '#fdf2f8',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch thuốc tím KMnO₄ màu tím đậm nhạt dần rồi mất màu hoàn toàn thành trong suốt khi sục khí SO₂.',
      observation_en: 'Deep purple KMnO4 solution fades rapidly to colorless as SO2 gas bubbles through.',
      why_vi: 'SO₂ khử mạnh ion MnO₄⁻ (+7, màu tím) về ion Mn²⁺ (+2, không màu) và bị oxi hóa lên SO₄²⁻.',
      why_en: 'Sulfur dioxide reduces purple permanganate MnO4- directly to colorless Mn2+ in aqueous solution.',
    },
    confidence: 1.0,
  },

  // 62. SO2(g) + Ca(OH)2(aq) -> CaSO3(s) + H2O(l)
  {
    schema: 'chemdex.program/1',
    id: 'so2_caoh2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'SO2(g) + Ca(OH)2(aq) -> CaSO3(s) + H2O(l)',
      ionic: 'SO2(g) + Ca(2+)(aq) + 2OH-(aq) -> CaSO3(s) + H2O(l)',
      species: [
        { formula: 'SO2', role: 'reactant', coeff: 1, phase: 'g', hazards: ['GHS06_toxic'] },
        { formula: 'Ca(OH)2', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CaSO3', role: 'product', coeff: 1, phase: 's', colorHex: '#f8fafc' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.45 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.58], intensity: 1.3, params: { morphology: 'fine_powder', color: '#f8fafc', nucleationRate: 46 } },
        { id: 'turb', atom: 'turbidityRise', anchor: 'bulk', window: [0, 0.5], intensity: 0.9, params: { targetTurbidity: 0.82 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.35, 1.0], intensity: 0.85, params: { stokesRadius_um: 1.6, sedimentColor: '#f8fafc', bedHeight_mm: 4.2 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.8,
        precipitate: { substance: 'CaSO3', morphology: 'fine_powder', color: '#f8fafc', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sục khí SO₂ vào nước vôi trong Ca(OH)₂ làm dung dịch đục trắng như sữa do tạo kết tủa CaSO₃.',
      observation_en: 'Bubbling SO2 through clear limewater turns it milky white as insoluble CaSO3 precipitates.',
      why_vi: 'SO₂ là oxit axit tác dụng với bazơ Ca(OH)₂ tạo muối sunfit không tan CaSO₃ (giống CO₂ nhưng khác ở tính khử với Br₂/KMnO₄).',
      why_en: 'Acidic oxide SO2 reacts with Ca(OH)2 to form milky-white calcium sulfite precipitate.',
    },
    confidence: 1.0,
  },

  // 63. CO2(g) + Ba(OH)2(aq) -> BaCO3(s) + H2O(l)
  {
    schema: 'chemdex.program/1',
    id: 'co2_baoh2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'CO2(g) + Ba(OH)2(aq) -> BaCO3(s) + H2O(l)',
      ionic: 'CO2(g) + Ba(2+)(aq) + 2OH-(aq) -> BaCO3(s) + H2O(l)',
      species: [
        { formula: 'CO2', role: 'reactant', coeff: 1, phase: 'g' },
        { formula: 'Ba(OH)2', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'BaCO3', role: 'product', coeff: 1, phase: 's', colorHex: '#ffffff' },
        { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'instant', halfTime_s: 0.4 },
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.55], intensity: 1.35, params: { morphology: 'fine_powder', color: '#ffffff', nucleationRate: 48 } },
        { id: 'turb', atom: 'turbidityRise', anchor: 'bulk', window: [0, 0.5], intensity: 0.92, params: { targetTurbidity: 0.85 } },
        { id: 'stokes', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.35, 1.0], intensity: 0.88, params: { stokesRadius_um: 1.7, sedimentColor: '#ffffff', bedHeight_mm: 4.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.82,
        precipitate: { substance: 'BaCO3', morphology: 'fine_powder', color: '#ffffff', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sục khí CO₂ vào dung dịch nước barit Ba(OH)₂ tạo kết tủa trắng mịn dày đặc BaCO₃.',
      observation_en: 'Bubbling CO2 into clear baryta water Ba(OH)2 immediately precipitates dense snowy-white BaCO3.',
      why_vi: 'Oxit axit CO₂ phản ứng với dung dịch Ba(OH)₂ tạo muối bari cacbonat kết tủa trắng.',
      why_en: 'Carbon dioxide reacts with aqueous barium hydroxide forming insoluble white barium carbonate.',
    },
    confidence: 1.0,
  },
];
