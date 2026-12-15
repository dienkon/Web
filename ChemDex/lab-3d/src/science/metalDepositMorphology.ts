import { identifySpecies, sameMolecularFormula } from './speciesIdentity';

/**
 * Distinct real-world electrochemical metal deposition & crystallization habits.
 * Governed by ΔE° (overpotential / driving force), anion depassivation (Cl⁻ vs SO₄²⁻ vs NO₃⁻),
 * native oxide passivation (Al₂O₃), concurrent H₂ evolution, and FCC/BCC crystal-plane anisotropy.
 */
export type MetalDepositHabit =
  | 'conformal_satin_film'    // Fe + CuSO4 (satin salmon-terracotta micro-film <1 µm), Zn + FeSO4 (thin dull charcoal Fe film)
  | 'nodular_crust'           // Fe + CuCl2 (Cl⁻ pitting & CuClx intermediates -> thicker, rougher brick-brown nodular crust)
  | 'globular_rosette'        // Al + CuSO4 (SO₄²⁻ poorly penetrates Al₂O₃ -> isolated 1–4 µm globular copper clusters at defects)
  | 'spongy_moss'             // Zn + CuSO4, Zn + CuCl2 (high ΔE° 1.10 V -> dark blackish-brown light-trapping porous copper sponge)
  | 'coral_sponge'            // Al + CuCl2 (Cl⁻ breaches Al₂O₃, ΔE° 2.00 V -> voluminous fluffy brick-red coral-like copper sponge)
  | 'dark_sponge_powder'      // Mg + CuSO4, Mg + AgNO3, Al + AgNO3, Mg + FeSO4 (extreme ΔE° + H₂ -> matte dark soot/powder clumps)
  | 'acicular_dendrite'       // Cu + AgNO3 (sweet-spot ΔE° 0.46 V -> classic Silver Tree / Arbor Dianae: bright 60° FCC needles)
  | 'velvet_moss_dendrite'    // Fe + AgNO3 (ΔE° 1.24 V -> dense, shorter fuzzy grey-silver mossy "silver fur")
  | 'feathery_bush_dendrite'  // Zn + AgNO3 (ΔE° 1.56 V -> dense, bushy, highly branched feathery silver-grey dendritic whiskers)
  | 'laminar_fern_plate';     // Zn + Pb(NO3)2 (Lead Tree / Arbor Saturni: flat lustrous blue-grey metallic fern leaf blades)

export interface MetalDepositVisualSpec {
  id: string;
  substrate: string;
  product: string;
  anion: 'SO4' | 'Cl' | 'NO3' | 'generic';
  deltaE0_V: number;
  habit: MetalDepositHabit;
  /** Whether a continuous conformal sheath/tarnish forms directly over the submerged substrate skin. */
  hasConformalSheath: boolean;
  /** Conformal sheath expansion factor (baseline & growth increment) when hasConformalSheath is true. */
  sheathRadialBoostBase: number;
  sheathRadialBoostGrow: number;
  sheathAxialBoostBase: number;
  sheathAxialBoostGrow: number;
  sheathColorFresh: string;
  sheathColorMature: string;
  sheathMetalness: number;
  sheathRoughness: number;
  /** Surface-anchored 3D crystal / sponge / crust aggregate appearance. */
  aggregateColorFresh: string;
  aggregateColorMature: string;
  aggregateMetalness: number;
  aggregateRoughness: number;
  aggregateEnvMapIntensity: number;
  /** Relative density of surface aggregates on a single specimen carrier (clamped by capacity). */
  preferredAggregatesPerCarrier: number;
  /** Whether detached/suspended crystal glint sparkles are physically realistic for this reaction. */
  sparklingCrystalGlint: boolean;
  morphologySummary_vi: string;
  morphologySummary_en: string;
}

const SPECS: Record<string, MetalDepositVisualSpec> = {
  // ── COPPER (Cu) CEMENTATION / DISPLACEMENT FAMILY ──────────────────────────
  fe_cuso4: {
    id: 'fe_cuso4',
    substrate: 'Fe',
    product: 'Cu',
    anion: 'SO4',
    deltaE0_V: 0.78,
    habit: 'conformal_satin_film',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.008,
    sheathRadialBoostGrow: 0.006,
    sheathAxialBoostBase: 1.002,
    sheathAxialBoostGrow: 0.003,
    sheathColorFresh: '#e87e52',   // Fresh salmon-copper micro-crystalline deposit
    sheathColorMature: '#c85028',  // Rich velvety-rough terracotta copper clinging to the submerged iron nail
    sheathMetalness: 0.56,
    sheathRoughness: 0.62,
    aggregateColorFresh: '#ec8154',
    aggregateColorMature: '#d4562e',
    aggregateMetalness: 0.74,
    aggregateRoughness: 0.38,
    aggregateEnvMapIntensity: 1.45,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Màng mạ đồng vi tinh thể mịn (<1 µm) màu đỏ hồng/đỏ gạch satin bám khít đồng đều theo đúng phần sắt ngập dung dịch.',
    morphologySummary_en: 'Dense, fine-grained (<1 µm) satin salmon-pink to terracotta copper film plating conformally over the submerged iron.',
  },
  fe_cucl2: {
    id: 'fe_cucl2',
    substrate: 'Fe',
    product: 'Cu',
    anion: 'Cl',
    deltaE0_V: 0.78,
    habit: 'nodular_crust',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.05,
    sheathRadialBoostGrow: 0.055,
    sheathAxialBoostBase: 1.008,
    sheathAxialBoostGrow: 0.01,
    sheathColorFresh: '#a84a2a',
    sheathColorMature: '#762d17',
    sheathMetalness: 0.58,
    sheathRoughness: 0.68,
    aggregateColorFresh: '#a44626',
    aggregateColorMature: '#722a15',
    aggregateMetalness: 0.54,
    aggregateRoughness: 0.72,
    aggregateEnvMapIntensity: 1.15,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Ion Cl⁻ phá màng oxit và ăn mòn lỗ cục bộ làm đồng kết tủa nhanh thành lớp vỏ sần hạt thô (nodular) màu đỏ nâu sẫm, xốp và dễ bong hơn trong CuSO₄.',
    morphologySummary_en: 'Aggressive Cl⁻ depassivation and pitting drive rapid deposition of a rougher, darker brick-brown nodular copper crust.',
  },
  zn_cuso4: {
    id: 'zn_cuso4',
    substrate: 'Zn',
    product: 'Cu',
    anion: 'SO4',
    deltaE0_V: 1.10,
    habit: 'spongy_moss',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.035,
    sheathRadialBoostGrow: 0.035,
    sheathAxialBoostBase: 1.005,
    sheathAxialBoostGrow: 0.008,
    sheathColorFresh: '#321911',   // Rapidly precipitated finely divided light-trapping blackish-brown copper
    sheathColorMature: '#492215',
    sheathMetalness: 0.28,
    sheathRoughness: 0.88,
    aggregateColorFresh: '#361b12',
    aggregateColorMature: '#4f2517',
    aggregateMetalness: 0.30,
    aggregateRoughness: 0.88,
    aggregateEnvMapIntensity: 0.90,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'ΔE° lớn (1.10 V) gây tạo mầm tức thời mạnh hơn tăng trưởng tinh thể: đồng bám dạng bọt rêu xốp (spongy moss) màu nâu đen bẫy ánh sáng, hoàn toàn khác lớp mạ mịn trên sắt.',
    morphologySummary_en: 'Large driving force (ΔE° = 1.10 V) causes diffusion-limited rapid nucleation of dark blackish-brown light-trapping spongy/mossy copper.',
  },
  zn_cucl2: {
    id: 'zn_cucl2',
    substrate: 'Zn',
    product: 'Cu',
    anion: 'Cl',
    deltaE0_V: 1.10,
    habit: 'spongy_moss',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.04,
    sheathRadialBoostGrow: 0.04,
    sheathAxialBoostBase: 1.006,
    sheathAxialBoostGrow: 0.008,
    sheathColorFresh: '#4d2316',
    sheathColorMature: '#73311a',
    sheathMetalness: 0.36,
    sheathRoughness: 0.84,
    aggregateColorFresh: '#542718',
    aggregateColorMature: '#7c341a',
    aggregateMetalness: 0.38,
    aggregateRoughness: 0.82,
    aggregateEnvMapIntensity: 0.95,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Kẽm phản ứng rất nhanh trong CuCl₂ tạo lớp đồng rêu xốp màu nâu đỏ sẫm đến nâu đen phồng tơi trên bề mặt hạt kẽm.',
    morphologySummary_en: 'Rapid chloride-assisted displacement coats zinc with fluffy dark reddish-brown to chocolate-black mossy copper tufts.',
  },
  al_cuso4: {
    id: 'al_cuso4',
    substrate: 'Al',
    product: 'Cu',
    anion: 'SO4',
    deltaE0_V: 2.00,
    habit: 'globular_rosette',
    hasConformalSheath: false, // Al₂O₃ prevents uniform continuous sheet plating in pure SO₄²⁻
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#a84a2a',
    sheathColorMature: '#82361d',
    sheathMetalness: 0.56,
    sheathRoughness: 0.70,
    aggregateColorFresh: '#a84a2a',
    aggregateColorMature: '#82361d',
    aggregateMetalness: 0.56,
    aggregateRoughness: 0.70,
    aggregateEnvMapIntensity: 1.10,
    preferredAggregatesPerCarrier: 6,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Ion SO₄²⁻ khó xuyên thủng màng thụ động Al₂O₃ nên đồng chỉ kết tinh cục bộ tại các vết xước/mép nhôm thành cụm hạt cầu (globular crystallites 1–4 µm) màu đỏ nâu thay vì phủ kín toàn lá.',
    morphologySummary_en: 'Sulfate poorly breaches the passive Al₂O₃ barrier, yielding isolated globular red-brown copper bead clusters at localized surface defects.',
  },
  al_cucl2: {
    id: 'al_cucl2',
    substrate: 'Al',
    product: 'Cu',
    anion: 'Cl',
    deltaE0_V: 2.00,
    habit: 'coral_sponge',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.03,
    sheathRadialBoostGrow: 0.04,
    sheathAxialBoostBase: 1.005,
    sheathAxialBoostGrow: 0.008,
    sheathColorFresh: '#96391d',
    sheathColorMature: '#752915',
    sheathMetalness: 0.40,
    sheathRoughness: 0.82,
    aggregateColorFresh: '#9c3b1e',
    aggregateColorMature: '#7a2b16',
    aggregateMetalness: 0.42,
    aggregateRoughness: 0.80,
    aggregateEnvMapIntensity: 1.00,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Ion Cl⁻ xuyên thủng nhanh màng Al₂O₃ giải phóng ΔE° = 2.00 V cùng bọt H₂ phụ: đồng mọc bung xốp dạng san hô/bông đỏ gạch (coral sponge) rất tơi và phồng thể tích.',
    morphologySummary_en: 'Chloride pitting unleashes vigorous exothermic Al displacement (ΔE° = 2.00 V), blooming voluminous fluffy brick-red coral-like copper sponge.',
  },
  mg_cuso4: {
    id: 'mg_cuso4',
    substrate: 'Mg',
    product: 'Cu',
    anion: 'SO4',
    deltaE0_V: 2.71,
    habit: 'dark_sponge_powder',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.03,
    sheathRadialBoostGrow: 0.035,
    sheathAxialBoostBase: 1.005,
    sheathAxialBoostGrow: 0.008,
    sheathColorFresh: '#351d16',
    sheathColorMature: '#4f271a',
    sheathMetalness: 0.26,
    sheathRoughness: 0.90,
    aggregateColorFresh: '#3a2018',
    aggregateColorMature: '#572c1d',
    aggregateMetalness: 0.28,
    aggregateRoughness: 0.88,
    aggregateEnvMapIntensity: 0.82,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Thế khử cực lớn (ΔE° = 2.71 V) kèm sủi khí H₂ mạnh phá vỡ trật tự mạng tinh thể: đồng kết tủa siêu mịn dạng bột xốp màu nâu đen/bồ hóng bám tơi quanh dải magie.',
    morphologySummary_en: 'Extreme potential difference (ΔE° = 2.71 V) and concurrent H₂ bubbling yield finely divided dark brown-black powdery spongy copper.',
  },

  // ── SILVER (Ag) CRYSTALLIZATION / DISPLACEMENT FAMILY ──────────────────────
  cu_agno3: {
    id: 'cu_agno3',
    substrate: 'Cu',
    product: 'Ag',
    anion: 'NO3',
    deltaE0_V: 0.46,
    habit: 'acicular_dendrite',
    hasConformalSheath: false,
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#eef2f7',
    sheathColorMature: '#dce4ee',
    sheathMetalness: 0.98,
    sheathRoughness: 0.12,
    aggregateColorFresh: '#eef2f7',
    aggregateColorMature: '#dce4ee',
    aggregateMetalness: 0.98,
    aggregateRoughness: 0.12,
    aggregateEnvMapIntensity: 2.15,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: true,
    morphologySummary_vi: 'Cây Bạc (Arbor Dianae) chuẩn mực: quá thế vừa phải (ΔE° = 0.46 V) cho phép Ag⁺ khuếch tán và kết tinh dọc trục song tinh FCC <111>/<110> góc ~60° thành nhánh kim bạc trắng lấp lánh sắc nét.',
    morphologySummary_en: 'Textbook Silver Tree (Arbor Dianae): mild overpotential (ΔE° = 0.46 V) favors long, mirror-bright silvery-white FCC acicular needles branching at ~60°.',
  },
  fe_agno3: {
    id: 'fe_agno3',
    substrate: 'Fe',
    product: 'Ag',
    anion: 'NO3',
    deltaE0_V: 1.24,
    habit: 'velvet_moss_dendrite',
    hasConformalSheath: false,
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#9ea6b2',
    sheathColorMature: '#b6bec9',
    sheathMetalness: 0.82,
    sheathRoughness: 0.42,
    aggregateColorFresh: '#9aa2ae',
    aggregateColorMature: '#b6bec9',
    aggregateMetalness: 0.82,
    aggregateRoughness: 0.42,
    aggregateEnvMapIntensity: 1.50,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Sắt khử Ag⁺ nhanh hơn đồng nhiều (ΔE° = 1.24 V) nên bạc kết tủa thành chùm sợi rêu mịn dày màu xám bạc mờ (giống lớp rêu/lông xám) ngắn và tơi hơn nhánh kim trên đồng.',
    morphologySummary_en: 'Higher driving force (ΔE° = 1.24 V) produces dense, fuzzy, hair-like grey-silver mossy tufts rather than long faceted needles.',
  },
  zn_agno3: {
    id: 'zn_agno3',
    substrate: 'Zn',
    product: 'Ag',
    anion: 'NO3',
    deltaE0_V: 1.56,
    habit: 'feathery_bush_dendrite',
    hasConformalSheath: false,
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#a8b1bd',
    sheathColorMature: '#cfd6df',
    sheathMetalness: 0.88,
    sheathRoughness: 0.30,
    aggregateColorFresh: '#adb5c0',
    aggregateColorMature: '#cfd6df',
    aggregateMetalness: 0.88,
    aggregateRoughness: 0.30,
    aggregateEnvMapIntensity: 1.75,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: true,
    morphologySummary_vi: 'Quá thế cao (ΔE° = 1.56 V) tạo lớp ranh giới khuếch tán mạnh: tinh thể bạc mọc rậm thành bụi lông chim mảnh màu xám sáng đến trắng bạc dễ gãy.',
    morphologySummary_en: 'High overpotential (ΔE° = 1.56 V) drives dense, highly branched, bushy feathery silver-grey dendritic clusters.',
  },
  al_agno3: {
    id: 'al_agno3',
    substrate: 'Al',
    product: 'Ag',
    anion: 'NO3',
    deltaE0_V: 2.46,
    habit: 'dark_sponge_powder',
    hasConformalSheath: false,
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#7b838e',
    sheathColorMature: '#9ca4b0',
    sheathMetalness: 0.66,
    sheathRoughness: 0.58,
    aggregateColorFresh: '#7b838e',
    aggregateColorMature: '#9ca4b0',
    aggregateMetalness: 0.66,
    aggregateRoughness: 0.58,
    aggregateEnvMapIntensity: 1.25,
    preferredAggregatesPerCarrier: 6,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Tại các điểm phá màng Al₂O₃, dòng khử cục bộ cực lớn (ΔE° = 2.46 V) kèm vi bọt H₂ khiến bạc kết tinh xáo trộn thành cụm bột xốp xám sẫm lốm đốm.',
    morphologySummary_en: 'Local oxide-film breaches unleash intense reduction (ΔE° = 2.46 V) and micro-H₂ turbulence, forming dark grey-silver spongy clumps.',
  },
  mg_agno3: {
    id: 'mg_agno3',
    substrate: 'Mg',
    product: 'Ag',
    anion: 'NO3',
    deltaE0_V: 3.17,
    habit: 'dark_sponge_powder',
    hasConformalSheath: false,
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#585f6a',
    sheathColorMature: '#757d8a',
    sheathMetalness: 0.52,
    sheathRoughness: 0.72,
    aggregateColorFresh: '#5c636e',
    aggregateColorMature: '#7a828f',
    aggregateMetalness: 0.52,
    aggregateRoughness: 0.72,
    aggregateEnvMapIntensity: 1.05,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Quá thế cực đoan (ΔE° = 3.17 V) kết hợp sủi khí H₂ mạnh làm vỡ hoàn toàn đối xứng tinh thể: bạc tách ra dạng khối bột xốp xám đen mờ thay vì cây tinh thể sắc cạnh.',
    morphologySummary_en: 'Extreme overpotential (ΔE° = 3.17 V) with vigorous H₂ evolution disrupts crystal symmetry into dark charcoal-grey powdery spongy silver.',
  },

  // ── LEAD (Pb) CRYSTALLIZATION FAMILY ───────────────────────────────────────
  zn_pbno32: {
    id: 'zn_pbno32',
    substrate: 'Zn',
    product: 'Pb',
    anion: 'NO3',
    deltaE0_V: 0.63,
    habit: 'laminar_fern_plate',
    hasConformalSheath: false,
    sheathRadialBoostBase: 1.0,
    sheathRadialBoostGrow: 0.0,
    sheathAxialBoostBase: 1.0,
    sheathAxialBoostGrow: 0.0,
    sheathColorFresh: '#96a0ae',
    sheathColorMature: '#7c8696',
    sheathMetalness: 0.92,
    sheathRoughness: 0.20,
    aggregateColorFresh: '#98a3b2',
    aggregateColorMature: '#7c8696',
    aggregateMetalness: 0.92,
    aggregateRoughness: 0.20,
    aggregateEnvMapIntensity: 1.75,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: true,
    morphologySummary_vi: 'Cây Chì (Arbor Saturni): chì kết tinh ưu tiên theo mặt FCC năng lượng thấp tạo các phiến lá mỏng phẳng hình lá dương xỉ răng cưa ánh kim xám xanh — bản rộng và dẹt khác hẳn tinh thể kim của bạc.',
    morphologySummary_en: 'Classic Lead Tree (Arbor Saturni): Pb FCC facet anisotropy grows broad, flat, shiny blue-grey metallic fern-like leaf plates rather than fine needles.',
  },

  // ── IRON (Fe) DISPLACEMENT FAMILY ──────────────────────────────────────────
  zn_feso4: {
    id: 'zn_feso4',
    substrate: 'Zn',
    product: 'Fe',
    anion: 'SO4',
    deltaE0_V: 0.32,
    habit: 'conformal_satin_film',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.03,
    sheathRadialBoostGrow: 0.025,
    sheathAxialBoostBase: 1.004,
    sheathAxialBoostGrow: 0.006,
    sheathColorFresh: '#5b636e',
    sheathColorMature: '#454c55',
    sheathMetalness: 0.66,
    sheathRoughness: 0.68,
    aggregateColorFresh: '#5b636e',
    aggregateColorMature: '#454c55',
    aggregateMetalness: 0.66,
    aggregateRoughness: 0.68,
    aggregateEnvMapIntensity: 1.05,
    preferredAggregatesPerCarrier: 6,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Chênh lệch thế điện cực nhỏ (ΔE° = 0.32 V) nên phản ứng diễn ra chậm, tạo lớp màng sắt mịn màu xám than mờ bám sát làm xỉn bề mặt hạt kẽm.',
    morphologySummary_en: 'Modest potential difference (ΔE° = 0.32 V) slowly plates a thin, dull matte charcoal-grey iron film onto the zinc surface.',
  },
  mg_feso4: {
    id: 'mg_feso4',
    substrate: 'Mg',
    product: 'Fe',
    anion: 'SO4',
    deltaE0_V: 1.93,
    habit: 'dark_sponge_powder',
    hasConformalSheath: true,
    sheathRadialBoostBase: 1.03,
    sheathRadialBoostGrow: 0.03,
    sheathAxialBoostBase: 1.005,
    sheathAxialBoostGrow: 0.006,
    sheathColorFresh: '#3c4148',
    sheathColorMature: '#2d3137',
    sheathMetalness: 0.42,
    sheathRoughness: 0.84,
    aggregateColorFresh: '#3c4148',
    aggregateColorMature: '#2d3137',
    aggregateMetalness: 0.42,
    aggregateRoughness: 0.84,
    aggregateEnvMapIntensity: 0.85,
    preferredAggregatesPerCarrier: 8,
    sparklingCrystalGlint: false,
    morphologySummary_vi: 'Magie khử mạnh Fe²⁺ (ΔE° = 1.93 V) kèm sủi khí H₂ do thủy phân tạo lớp sắt bột xốp màu xám đen bám tơi trên dải magie.',
    morphologySummary_en: 'Vigorous magnesium reduction (ΔE° = 1.93 V) with side H₂ evolution forms a loose, dark charcoal-black powdery iron deposit.',
  },
};

const REACTION_ALIASES: Record<string, string> = {
  fe_cuso4_displacement: 'fe_cuso4',
  fe_cucl2_displacement: 'fe_cucl2',
  zn_cuso4_displacement: 'zn_cuso4',
  zn_cucl2_displacement: 'zn_cucl2',
  al_cuso4_displacement: 'al_cuso4',
  al_cucl2_displacement: 'al_cucl2',
  mg_cuso4_displacement: 'mg_cuso4',
  cu_agno3_displacement: 'cu_agno3',
  fe_agno3_displacement: 'fe_agno3',
  zn_agno3_displacement: 'zn_agno3',
  al_agno3_displacement: 'al_agno3',
  mg_agno3_displacement: 'mg_agno3',
  zn_pbno32_displacement: 'zn_pbno32',
  'zn+pb(no3)2': 'zn_pbno32',
  zn_feso4_displacement: 'zn_feso4',
  mg_feso4_displacement: 'mg_feso4',
};

export function canonicalDepositReactionId(reactionId?: string): string | undefined {
  if (!reactionId) return undefined;
  const key = reactionId.trim().toLowerCase();
  const mapped = REACTION_ALIASES[key] ?? key;
  return SPECS[mapped] ? mapped : undefined;
}

export function allMetalDepositSpecs(): readonly MetalDepositVisualSpec[] {
  return Object.values(SPECS);
}

/**
 * Resolves the scientifically accurate crystal/deposition visual spec for any
 * metal displacement reaction, falling back cleanly by (substrate, product) or product.
 */
export function resolveMetalDepositSpec(
  product: string,
  reactionId?: string,
  substrate?: string,
): MetalDepositVisualSpec {
  const canonical = canonicalDepositReactionId(reactionId);
  if (canonical) return SPECS[canonical];

  const prodBase = identifySpecies(product).formula;
  const subBase = substrate ? identifySpecies(substrate).formula : undefined;

  if (subBase) {
    const byPair = Object.values(SPECS).find(
      spec => sameMolecularFormula(spec.product, prodBase) && sameMolecularFormula(spec.substrate, subBase),
    );
    if (byPair) return byPair;
  }

  if (sameMolecularFormula(prodBase, 'Ag')) return SPECS.cu_agno3;
  if (sameMolecularFormula(prodBase, 'Pb')) return SPECS.zn_pbno32;
  if (sameMolecularFormula(prodBase, 'Fe')) return SPECS.zn_feso4;
  return SPECS.fe_cuso4;
}
