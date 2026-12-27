import { aluminumReactionEnthalpy_J_mol } from '../science/aluminumHydroxideEquilibrium';
import { identifySpecies } from '../science/speciesIdentity';
import { findChemical } from '../data/chemicals';
import { getSolidMechanicalProfile } from '../science/solidMechanicalProfile';

export interface ReactionScienceDetail {
  reactionKey: string;
  deltaH_kJ?: number;
  activationCondition_vi: string;
  activationCondition_en: string;
  mechanism_vi: string;
  mechanism_en: string;
  observable_vi?: string;
  observable_en?: string;
  classification_vi?: string;
  classification_en?: string;
}

export interface SubstanceScienceSummary {
  formula: string;
  name_vi: string;
  name_en: string;
  molarMass: number;
  phaseLabel_vi: string;
  phaseLabel_en: string;
  color: string;
  crystalOrBond_vi: string;
  crystalOrBond_en: string;
  physicalConstants_vi: string;
  physicalConstants_en: string;
}

/**
 * Authoritative thermodynamic, mechanistic, and real-observation enrichment
 * indexed by canonical reaction ID or key substring. Values match standard
 * NIST / CRC / GDPT 2018 chemistry references.
 */
const REACTION_SCIENCE_TABLE: Array<{ match: RegExp; data: ReactionScienceDetail }> = [
  {
    match: /na_h2o|sodium_water/i,
    data: {
      reactionKey: 'na_h2o',
      deltaH_kJ: -368,
      activationCondition_vi: 'Nhiệt độ phòng; bề mặt nước thoáng khí (O₂ ≥ 12% để xảy ra cháy nổ phụ H₂/O₂)',
      activationCondition_en: 'Room temperature; open air surface (O₂ ≥ 12% enables secondary H₂/O₂ ignition)',
      mechanism_vi: 'Na (E° = −2.71 V) nhường mạnh 1e cho phân tử H₂O khử H⁺ thành H₂↑; phản ứng tỏa −184 kJ/mol Na làm Na nóng chảy (97.8 °C) vo thành giọt cầu trượt trên đệm hơi Leidenfrost. H₂ thoát ra trộn với O₂ không khí trong giới hạn 4%–75% tự bốc cháy phát ánh sáng vạch D 589 nm vàng cam và tia lửa nổ lách tách.',
      mechanism_en: 'Na (E° = −2.71 V) reduces H₂O to H₂↑ and OH⁻; exothermic heat (−184 kJ/mol Na) melts Na (97.8 °C) into a Leidenfrost globule while H₂/O₂ pockets ignite in crackling 589 nm yellow sparks.',
      classification_vi: 'Oxi hóa – khử mãnh liệt (Kim loại kiềm + Nước)',
      classification_en: 'Vigorous Redox (Alkali Metal + Water)',
    },
  },
  {
    match: /k_h2o|potassium_water/i,
    data: {
      reactionKey: 'k_h2o',
      deltaH_kJ: -393,
      activationCondition_vi: 'Nhiệt độ phòng; tự bốc cháy ngay lập tức trong không khí có O₂',
      activationCondition_en: 'Room temperature; self-ignites immediately in ambient O₂',
      mechanism_vi: 'K (E° = −2.93 V, nhiệt độ nóng chảy thấp 63.5 °C) phản ứng nhanh hơn Na, lập tức nóng chảy và đốt cháy khí H₂ sinh ra với ngọn lửa tím hoa cà đặc trưng (phổ phát xạ 766.5 nm & 404.4 nm của K⁺).',
      mechanism_en: 'K (E° = −2.93 V, m.p. 63.5 °C) melts instantaneously and auto-ignites evolved H₂ with characteristic lilac-violet atomic emission (766.5 & 404.4 nm).',
      classification_vi: 'Oxi hóa – khử mãnh liệt (Tự bốc cháy)',
      classification_en: 'Vigorous Auto-Igniting Redox',
    },
  },
  {
    match: /fe_cuso4|iron_copper/i,
    data: {
      reactionKey: 'fe_cuso4',
      deltaH_kJ: -152,
      activationCondition_vi: 'Nhiệt độ phòng, thanh/đinh Fe ngập tiếp xúc dung dịch CuSO₄ (anion SO₄²⁻ trơ không ăn mòn lỗ)',
      activationCondition_en: 'Room temperature; Fe metal submerged in aqueous CuSO₄ (non-pitting SO₄²⁻ medium)',
      mechanism_vi: 'Fe đứng trước Cu trong dãy điện hóa (ΔE° = +0.78 V), nhường 2e trực tiếp cho ion Cu²⁺ tại bề mặt kim loại. Quá thế vừa phải giúp nguyên tử Cu có thời gian sắp xếp thành lớp mạ vi tinh thể mịn (<1 µm) màu đỏ hồng/đỏ gạch satin bám khít đúng phần Fe ngập dung dịch; đồng thời màu xanh lam của Cu²⁺ nhạt dần sang xanh lục nhạt của FeSO₄.',
      mechanism_en: 'Moderate driving force (ΔE° = +0.78 V) in inert sulfate media plates a dense, fine-grained (<1 µm) satin salmon-terracotta copper sheath strictly below the waterline while blue Cu²⁺ shifts to pale-green Fe²⁺.',
      classification_vi: 'Phản ứng thế kim loại – Mạ đồng mịn bám sát (Conformal Film)',
      classification_en: 'Single Displacement – Conformal Satin Copper Plating',
    },
  },
  {
    match: /fe_cucl2/i,
    data: {
      reactionKey: 'fe_cucl2',
      deltaH_kJ: -154,
      activationCondition_vi: 'Nhiệt độ phòng; ion Cl⁻ hoạt tính cao phá nhanh màng oxit trên Fe',
      activationCondition_en: 'Room temperature; aggressive Cl⁻ ions rapidly depassivate Fe oxide film',
      mechanism_vi: 'Dù cùng cặp Fe/Cu (ΔE° = +0.78 V), ion Cl⁻ kích thước nhỏ xuyên thủng màng oxit gây ăn mòn lỗ vi pin và tạo trung gian cloro-đồng: đồng kết tủa nhanh hơn thành lớp vỏ sần hạt thô (nodular crust) màu đỏ nâu sẫm, xốp và kém mịn hơn trong CuSO₄.',
      mechanism_en: 'Despite the same Fe/Cu potential (+0.78 V), aggressive Cl⁻ pitting and chloro-copper intermediates accelerate nucleation into a thicker, rougher dark brick-brown nodular crust.',
      classification_vi: 'Phản ứng thế – Vỏ đồng hạt thô do hiệu ứng ion Cl⁻',
      classification_en: 'Single Displacement – Chloride-Accelerated Nodular Crust',
    },
  },
  {
    match: /zn_cuso4|zn_cucl2/i,
    data: {
      reactionKey: 'zn_cuso4',
      deltaH_kJ: -219,
      activationCondition_vi: 'Nhiệt độ phòng; hạt/lá kẽm tiếp xúc dung dịch muối đồng(II)',
      activationCondition_en: 'Room temperature; zinc granules/strip immersed in aqueous Cu(II) salt',
      mechanism_vi: 'Zn (E° = −0.76 V) có thế khử mạnh hơn Fe nhiều nên ΔE° = +1.10 V gây dòng truyền electron tức thời: đồng tạo mầm ồ ạt khắp giao diện thành lớp rêu xốp (spongy moss) màu nâu đen hấp thụ ánh sáng, hoàn toàn khác lớp mạ đỏ hồng mịn trên sắt.',
      mechanism_en: 'High overpotential (ΔE° = +1.10 V) drives diffusion-limited rapid nucleation of light-trapping, dark blackish-brown spongy mossy copper that flakes easily off etched zinc.',
      classification_vi: 'Phản ứng thế quá thế cao – Đồng rêu xốp nâu đen (Spongy Moss)',
      classification_en: 'High-Overpotential Displacement – Dark Spongy Copper Moss',
    },
  },
  {
    match: /al_cuso4/i,
    data: {
      reactionKey: 'al_cuso4',
      deltaH_kJ: -1256,
      activationCondition_vi: 'Bị kìm hãm mạnh bởi màng thụ động Al₂O₃ do SO₄²⁻ khó xuyên thủng; chỉ xảy ra tại vết xước/mép nhôm',
      activationCondition_en: 'Strongly inhibited by native Al₂O₃ in pure sulfate media; nucleates locally at scratches/defects',
      mechanism_vi: 'Tuy ΔE° = +2.00 V rất lớn, ion SO₄²⁻ kích thước lớn không phá được màng oxit Al₂O₃ bền chắc. Phản ứng chỉ kích hoạt cục bộ tại khuyết tật bề mặt, kết tinh đồng thành các cụm hạt cầu nhỏ (globular crystallites 1–4 µm) màu đỏ nâu lốm đốm.',
      mechanism_en: 'Bulky SO₄²⁻ fails to pit the passivating Al₂O₃ layer; copper deposits only as isolated reddish-brown globular bead clusters (1–4 µm) at localized oxide breaches.',
      classification_vi: 'Phản ứng thế bị thụ động hóa – Cụm cầu đồng cục bộ (Globular)',
      classification_en: 'Passivated Displacement – Localized Globular Copper Clusters',
    },
  },
  {
    match: /al_cucl2/i,
    data: {
      reactionKey: 'al_cucl2',
      deltaH_kJ: -1256,
      activationCondition_vi: 'Ion Cl⁻ xuyên thủng ngay màng Al₂O₃ ở nhiệt độ phòng; tỏa nhiệt mạnh kèm sủi bọt khí H₂ phụ',
      activationCondition_en: 'Cl⁻ immediately pits Al₂O₃ at room temperature; highly exothermic with concurrent H₂ evolution',
      mechanism_vi: 'Ion Cl⁻ phá tan màng Al₂O₃ giải phóng ΔE° = +2.00 V trong hàng loạt vi pin điện hóa: đồng kết tủa cực nhanh thành khối xốp dạng san hô/bông màu đỏ gạch (coral sponge) phồng thể tích, đồng thời Al trần phản ứng phụ với nước sinh bọt khí H₂.',
      mechanism_en: 'Chloride pitting rips away Al₂O₃, unleashing vigorous exothermic Cu²⁺ reduction into voluminous brick-red coral-like spongy copper alongside H₂ evolution from bare Al + H₂O.',
      classification_vi: 'Phản ứng thế phá màng Cl⁻ – Đồng xốp san hô (Coral Sponge)',
      classification_en: 'Chloride-Activated Displacement – Voluminous Coral Copper Sponge',
    },
  },
  {
    match: /mg_cuso4/i,
    data: {
      reactionKey: 'mg_cuso4',
      deltaH_kJ: -536,
      activationCondition_vi: 'Nhiệt độ phòng; tỏa nhiệt mạnh và kèm phản ứng phụ Mg + 2H₂O → Mg(OH)₂ + H₂↑',
      activationCondition_en: 'Room temperature; strongly exothermic with concurrent Mg + 2H₂O → Mg(OH)₂ + H₂↑',
      mechanism_vi: 'Hiệu thế khổng lồ ΔE° = +2.71 V cùng luồng khí H₂ sôi sục làm tan vỡ mọi mầm tinh thể có trật tự: đồng tách ra ở dạng bột xốp siêu mịn màu nâu đen/bồ hóng (dark sponge powder) bám tơi quanh dải magie.',
      mechanism_en: 'Extreme overpotential (ΔE° = +2.71 V) combined with vigorous H₂ bubbling yields finely divided dark brown-black soot-like copper powder.',
      classification_vi: 'Phản ứng thế quá thế cực lớn – Đồng bột xốp nâu đen',
      classification_en: 'Extreme-Overpotential Displacement – Dark Powdery Copper Sponge',
    },
  },
  {
    match: /cu_agno3/i,
    data: {
      reactionKey: 'cu_agno3',
      deltaH_kJ: -147,
      activationCondition_vi: 'Nhiệt độ phòng; dây/phoi đồng sạch ngập trong dung dịch AgNO₃',
      activationCondition_en: 'Room temperature; clean Cu wire/turnings immersed in aqueous AgNO₃',
      mechanism_vi: 'Cây Bạc (Arbor Dianae): ΔE° = +0.46 V nằm ở "vùng vàng" cơ chế Barton–Bockris — đủ chậm để Ag⁺ khuếch tán về các đỉnh nhọn và kết tinh theo trục song tinh FCC <111>/<110> góc ~60° thành nhánh kim bạc trắng lấp lánh sắc nét; ion Cu²⁺ tan ra làm dung dịch hóa xanh lam ngọc.',
      mechanism_en: 'Arbor Dianae (Silver Tree): mild overpotential (ΔE° = +0.46 V) sits in the Barton–Bockris sweet spot, growing sparkling metallic-white 60° FCC acicular silver needles as aqueous Cu²⁺ turns the solution azure blue.',
      classification_vi: 'Phản ứng thế – Cây Bạc tinh thể kim FCC (Acicular Dendrite)',
      classification_en: 'Single Displacement – Silver Tree Acicular FCC Needles',
    },
  },
  {
    match: /fe_agno3/i,
    data: {
      reactionKey: 'fe_agno3',
      deltaH_kJ: -300,
      activationCondition_vi: 'Nhiệt độ phòng; sắt ngập trong dung dịch AgNO₃',
      activationCondition_en: 'Room temperature; iron immersed in aqueous AgNO₃',
      mechanism_vi: 'Với ΔE° = +1.24 V cao hơn nhiều so với Cu (+0.46 V), tốc độ tạo mầm bạc trên sắt rất nhanh tạo nên lớp rêu bạc xám dày ngắn dạng lông nhung (velvet moss / silver fur) dễ bong, mờ hơn các tinh thể kim lấp lánh trên đồng.',
      mechanism_en: 'Higher driving force (ΔE° = +1.24 V vs +0.46 V for Cu) accelerates nucleation into dense, short, fuzzy grey-silver mossy tufts ("silver fur") rather than long faceted needles.',
      classification_vi: 'Phản ứng thế – Rêu bạc xám mịn (Velvet Moss)',
      classification_en: 'Single Displacement – Fuzzy Grey-Silver Velvet Moss',
    },
  },
  {
    match: /zn_agno3/i,
    data: {
      reactionKey: 'zn_agno3',
      deltaH_kJ: -365,
      activationCondition_vi: 'Nhiệt độ phòng; hạt/lá kẽm ngập trong dung dịch AgNO₃',
      activationCondition_en: 'Room temperature; zinc metal immersed in aqueous AgNO₃',
      mechanism_vi: 'Quá thế lớn (ΔE° = +1.56 V) tạo vùng cạn kiệt khuếch tán mạnh quanh kẽm: tinh thể bạc rẽ nhánh dày đặc dạng bụi lông chim mảnh màu xám sáng đến trắng bạc (feathery bush dendrites).',
      mechanism_en: 'High overpotential (ΔE° = +1.56 V) drives diffusion-limited fractal branching into dense, fragile feathery silver-grey dendritic bushes.',
      classification_vi: 'Phản ứng thế – Bụi tinh thể bạc lông chim (Feathery Bush)',
      classification_en: 'Single Displacement – Feathery Bush Silver Dendrites',
    },
  },
  {
    match: /al_agno3|mg_agno3/i,
    data: {
      reactionKey: 'mg_agno3',
      deltaH_kJ: -678,
      activationCondition_vi: 'Quá thế cực cao (ΔE° = 2.46–3.17 V), tỏa nhiệt mạnh kèm sủi bọt khí H₂ phụ',
      activationCondition_en: 'Extreme overpotential (ΔE° = 2.46–3.17 V), strongly exothermic with concurrent H₂ evolution',
      mechanism_vi: 'Vượt xa ngưỡng quá thế kết tinh nhánh có trật tự và bị khuấy động bởi bọt khí H₂: bạc kết tủa tức thời thành cụm bột xốp màu xám than mờ (dark sponge powder) thay vì nhánh cây pha lê.',
      mechanism_en: 'Overpotential far beyond the dendritic threshold plus H₂ bubble turbulence shatters crystal symmetry into matte dark charcoal-grey powdery spongy silver clumps.',
      classification_vi: 'Phản ứng thế quá thế cực đại – Bột bạc xốp xám than',
      classification_en: 'Extreme-Overpotential Displacement – Dark Spongy Silver Powder',
    },
  },
  {
    match: /zn_pbno32|zn\+pb/i,
    data: {
      reactionKey: 'zn_pbno32',
      deltaH_kJ: -152,
      activationCondition_vi: 'Nhiệt độ phòng; kẽm tiếp xúc dung dịch Pb(NO₃)₂',
      activationCondition_en: 'Room temperature; zinc immersed in aqueous Pb(NO₃)₂',
      mechanism_vi: 'Cây Chì (Arbor Saturni): ΔE° = +0.63 V cùng dị hướng năng lượng bề mặt mạng FCC của chì khiến tinh thể ưu tiên phát triển thành các phiến lá 2D phẳng, bản rộng, răng cưa hình lá dương xỉ ánh kim xám xanh — khác hẳn dạng kim mảnh của cây bạc.',
      mechanism_en: 'Lead Tree (Arbor Saturni): Pb FCC surface-energy anisotropy at ΔE° = +0.63 V grows broad, flat, shiny bluish-grey serrated metallic fern-leaf plates instead of thin needles.',
      classification_vi: 'Phản ứng thế – Cây Chì phiến lá dương xỉ (Laminar Fern Plates)',
      classification_en: 'Single Displacement – Lead Tree Laminar Fern Plates',
    },
  },
  {
    match: /zn_feso4|mg_feso4/i,
    data: {
      reactionKey: 'zn_feso4',
      deltaH_kJ: -65,
      activationCondition_vi: 'Nhiệt độ phòng; với Zn diễn ra chậm (ΔE° = +0.32 V), với Mg nhanh hơn và kèm H₂ phụ',
      activationCondition_en: 'Room temperature; slow on Zn (ΔE° = +0.32 V), vigorous with H₂ side-bubbles on Mg (+1.93 V)',
      mechanism_vi: 'Trên Zn, thế khử chênh lệch nhỏ tạo lớp màng sắt mịn màu xám than mờ bám chặt làm xỉn kẽm. Trên Mg, quá thế lớn kèm bọt H₂ từ thủy phân Fe²⁺ tạo lớp sắt bột xốp màu xám đen.',
      mechanism_en: 'On Zn, modest ΔE° (+0.32 V) slowly plates a thin dull charcoal-grey iron film; on Mg (+1.93 V), vigorous reduction with H₂ forms loose dark-black iron powder.',
      classification_vi: 'Phản ứng thế – Màng/bột sắt xám than',
      classification_en: 'Single Displacement – Matte Dark-Grey / Black Iron Deposit',
    },
  },
  {
    match: /tollens|silver_mirror/i,
    data: {
      reactionKey: 'tollens_mirror',
      deltaH_kJ: -160,
      activationCondition_vi: 'Đun ấm nhẹ (~50–70 °C) trong bình thủy tinh sạch ưa nước; phức [Ag(NH₃)₂]⁺ bị khử êm dịu',
      activationCondition_en: 'Gentle warming (~50–70 °C) in clean hydrophilic glassware; mild [Ag(NH₃)₂]⁺ reduction',
      mechanism_vi: 'Phức [Ag(NH₃)₂]⁺ giải phóng nồng độ Ag⁺ cực thấp nên không mọc nhánh cây mà ban đầu tạo huyền phù keo bạc màu nâu khói, sau đó các hạt nano Ag tụ kết thành màng gương bạc phẳng nhẵn phản xạ cao trên thành thủy tinh.',
      mechanism_en: 'Low free [Ag⁺] from [Ag(NH₃)₂]⁺ avoids dendritic spikes, nucleating first a faint smoky-brown colloidal silver haze that coalesces into a continuous mirror-bright film on the glass wall.',
      classification_vi: 'Oxi hóa – khử tạo màng gương kim loại (Phản ứng tráng bạc)',
      classification_en: 'Redox Thin-Film Deposition (Tollens Silver Mirror)',
    },
  },
  {
    match: /cu_hno3_dil|fe_hno3_dil/i,
    data: {
      reactionKey: 'cu_hno3_dil',
      deltaH_kJ: -220,
      activationCondition_vi: 'HNO₃ loãng ở nhiệt độ phòng; bình hở có O₂ gây phản ứng dây chuyền hóa nâu NO → NO₂',
      activationCondition_en: 'Dilute HNO₃ at room temperature; open O₂ headspace drives chained NO → NO₂ oxidation',
      mechanism_vi: 'Ion NO₃⁻ trong môi trường H⁺ oxi hóa kim loại và bị khử xuống NO(g) không màu (N⁺⁵ → N⁺²). Bọt NO nổi lên mặt thoáng lập tức kết hợp O₂ không khí: 2NO + O₂ → 2NO₂↑ (nâu đỏ).',
      mechanism_en: 'Nitrate in acidic medium oxidizes metal while reducing to colorless NO(g). Escaping NO immediately reacts with atmospheric O₂ above the meniscus: 2NO + O₂ → 2NO₂↑ (reddish-brown).',
      classification_vi: 'Oxi hóa – khử dây chuyền (NO → NO₂)',
      classification_en: 'Chained Redox (NO → NO₂ Air Oxidation)',
    },
  },
  {
    match: /cu_hno3_conc/i,
    data: {
      reactionKey: 'cu_hno3_conc',
      deltaH_kJ: -158,
      activationCondition_vi: 'HNO₃ đặc (68%), thực hiện trong tủ hút vì khí NO₂ rất độc',
      activationCondition_en: 'Concentrated HNO₃ (68%), fume hood required for toxic NO₂',
      mechanism_vi: 'HNO₃ đặc có tính oxi hóa cực mạnh chuyển trực tiếp N⁺⁵ → N⁺⁴ tạo ngay luồng khí NO₂ màu nâu đỏ dày đặc cùng dung dịch Cu(NO₃)₂ xanh lục đậm → xanh lam.',
      mechanism_en: 'Concentrated HNO₃ reduces directly to N(+4), evolving dense reddish-brown NO₂ vapor immediately while forming deep emerald/blue Cu(NO₃)₂.',
      classification_vi: 'Oxi hóa – khử mạnh (Sinh khí NO₂ độc)',
      classification_en: 'Strong Redox (Dense NO₂ Evolution)',
    },
  },
  {
    match: /feso4_naoh/i,
    data: {
      reactionKey: 'feso4_naoh',
      deltaH_kJ: -46,
      activationCondition_vi: 'Nhiệt độ phòng; tiếp xúc O₂ không khí sẽ kích hoạt dây chuyền oxy hóa Fe(OH)₂ → Fe(OH)₃',
      activationCondition_en: 'Room temperature; ambient O₂ triggers chained Fe(OH)₂ → Fe(OH)₃ oxidation',
      mechanism_vi: 'Ban đầu Fe²⁺ + 2OH⁻ tạo kết tủa keo Fe(OH)₂ trắng xanh nhạt. Do Fe²⁺ rất dễ bị oxi hóa trong môi trường kiềm, O₂ hòa tan từ mặt thoáng oxi hóa dần Fe(OH)₂ → green rust (xanh rêu sẫm) → Fe(OH)₃ nâu đỏ.',
      mechanism_en: 'Fe²⁺ precipitates as pale sage-green Fe(OH)₂ gel; dissolved atmospheric O₂ then progressively oxidizes it via dark green-rust intermediates to rust-brown Fe(OH)₃.',
      classification_vi: 'Trao đổi ion nối tiếp oxi hóa không khí',
      classification_en: 'Ionic Precipitation + Chained Air Oxidation',
    },
  },
  {
    match: /limewater|caoh2_co2/i,
    data: {
      reactionKey: 'caoh2_co2',
      deltaH_kJ: -113,
      activationCondition_vi: 'Sục CO₂ vào nước vôi trong; sục tiếp CO₂ dư chuyển sang nấc 2 hòa tan kết tủa',
      activationCondition_en: 'Bubble CO₂ into clear limewater; excess CO₂ shifts to Stage-2 redissolution',
      mechanism_vi: 'Nấc 1: CO₂ + 2OH⁻ → CO₃²⁻ + H₂O kết hợp Ca²⁺ tạo tinh thể calcit CaCO₃↓ trắng đục (Ksp = 3.36×10⁻⁹). Nấc 2 (CO₂ dư): CaCO₃ + CO₂ + H₂O ⇌ Ca²⁺ + 2HCO₃⁻ làm dung dịch trong suốt trở lại.',
      mechanism_en: 'Stage 1 precipitates fine white calcite CaCO₃ (Ksp = 3.36×10⁻⁹); continued excess CO₂ converts carbonate into soluble Ca(HCO₃)₂, clearing the suspension.',
      classification_vi: 'Phản ứng tạo kết tủa 2 nấc (Nước vôi trong)',
      classification_en: 'Two-Stage Carbonate Precipitation',
    },
  },
  {
    match: /caco3_co2_excess/i,
    data: {
      reactionKey: 'caco3_co2_excess',
      deltaH_kJ: -32,
      activationCondition_vi: 'CO₂ hòa tan dư trong huyền phù CaCO₃',
      activationCondition_en: 'Excess dissolved CO₂ in aqueous CaCO₃ suspension',
      mechanism_vi: 'Axit cacbonic H₂CO₃ proton hóa ion CO₃²⁻ trên bề mặt hạt CaCO₃ tạo ion HCO₃⁻ tan hoàn toàn, làm giảm độ đục về dung dịch Ca(HCO₃)₂ trong suốt.',
      mechanism_en: 'Dissolved CO₂/H₂CO₃ protonates solid carbonate into soluble bicarbonate HCO₃⁻, returning milky limewater to crystal clarity.',
      classification_vi: 'Hòa tan kết tủa (Cân bằng cacbonat)',
      classification_en: 'Carbonate Redissolution Equilibrium',
    },
  },
  {
    match: /caco3_hcl|na2co3_hcl|nahco3_hcl/i,
    data: {
      reactionKey: 'carbonate_acid',
      deltaH_kJ: -15,
      activationCondition_vi: 'Nhiệt độ phòng; đập nhỏ mảnh CaCO₃ làm tăng mạnh diện tích tiếp xúc & tốc độ sủi bọt',
      activationCondition_en: 'Room temperature; cleaving CaCO₃ increases surface area and CO₂ bubbling rate',
      mechanism_vi: 'Axit mạnh đẩy axit yếu H₂CO₃ ra khỏi muối cacbonat; H₂CO₃ kém bền phân hủy tức thì thành H₂O và khí CO₂↑ nặng hơn không khí (d = 1.52). Có thể nối ống dẫn khí sang bình nước vôi trong để nhận biết.',
      mechanism_en: 'Strong acid protonates carbonate to unstable H₂CO₃, decomposing rapidly into water and dense CO₂↑ gas (d = 1.52 vs air) ideal for gas-tube delivery.',
      classification_vi: 'Trao đổi ion – Sinh khí CO₂',
      classification_en: 'Acid-Carbonate Gas Evolution',
    },
  },
  {
    match: /zn_hcl|mg_hcl|fe_hcl|al_hcl/i,
    data: {
      reactionKey: 'metal_hcl',
      deltaH_kJ: -153,
      activationCondition_vi: 'Nhiệt độ phòng; tốc độ tỉ lệ thuận diện tích bề mặt kim loại & nồng độ [H⁺]',
      activationCondition_en: 'Room temperature; rate scales with exposed metal area & [H⁺]',
      mechanism_vi: 'Kim loại đứng trước H trong dãy hoạt động hóa học nhường electron cho ion H⁺(aq) tạo khí H₂↑ nhẹ nhất (d = 0.07) nổi nhanh lên mặt thoáng và muối clorua tan.',
      mechanism_en: 'Active metal reduces aqueous H⁺ to buoyant colorless H₂↑ gas (d = 0.07 vs air) and soluble metal chloride.',
      classification_vi: 'Thế kim loại – Giải phóng khí H₂',
      classification_en: 'Metal-Acid Displacement (H₂ Evolution)',
    },
  },
  {
    match: /pbi2|golden_rain|pbno32_ki/i,
    data: {
      reactionKey: 'pbi2_golden_rain',
      deltaH_kJ: -48,
      activationCondition_vi: 'Tạo kết tủa vàng ngay ở nhiệt độ phòng; đun nóng ~85 °C tan hoàn toàn rồi làm nguội chậm kết tinh bản lục giác lấp lánh',
      activationCondition_en: 'Instant yellow precipitate at 25 °C; heating to ~85 °C dissolves PbI₂ and slow cooling crystallizes sparkling hexagonal platelets',
      mechanism_vi: 'PbI₂ có độ tan thay đổi rất mạnh theo nhiệt độ (0.044 g/100mL ở 0 °C → 0.41 g/100mL ở 100 °C). Khi làm nguội chậm dung dịch bão hòa nóng, tinh thể PbI₂ mọc theo mạng lớp lục phương (hexagonal CdI₂-type) tạo vảy 6 cạnh ánh vàng lấp lánh.',
      mechanism_en: 'Strongly temperature-dependent solubility allows hot-dissolved PbI₂ to recrystallize into thin 6-sided CdI₂-type hexagonal golden platelets ("Golden Rain").',
      classification_vi: 'Trao đổi ion & Tái kết tinh tinh thể lục giác',
      classification_en: 'Precipitation & Hexagonal Recrystallization',
    },
  },
  {
    match: /cuso4_nh3/i,
    data: {
      reactionKey: 'cuso4_nh3',
      deltaH_kJ: -72,
      activationCondition_vi: 'NH₃ vừa đủ tạo kết tủa xanh lam Cu(OH)₂; NH₃ dư hòa tan tạo phức xanh thẫm',
      activationCondition_en: 'Stoichiometric NH₃ precipitates Cu(OH)₂; excess NH₃ dissolves it into deep royal-blue complex',
      mechanism_vi: 'Nấc 1: NH₃ + H₂O tạo OH⁻ kết tủa Cu(OH)₂ xanh lam. Nấc 2: 4 phối tử NH₃ tạo liên kết cho-nhận với ion trung tâm Cu²⁺ hình thành phức vuông phẳng [Cu(NH₃)₄(H₂O)₂]²⁺ màu xanh lam thẫm (nước Schweizer).',
      mechanism_en: 'Initial hydroxide precipitation transitions into ligand coordination as four NH₃ donors form deep royal-blue [Cu(NH₃)₄(H₂O)₂]²⁺.',
      classification_vi: 'Phản ứng tạo phức phối trí 2 nấc',
      classification_en: 'Two-Stage Coordination Complexation',
    },
  },
  {
    match: /alcl3_naoh|aloh3_naoh|al2so43?_naoh/i,
    data: {
      reactionKey: 'al_amphoteric',
      activationCondition_vi: 'NaOH vừa đủ tạo keo trắng Al(OH)₃; NaOH dư hòa tan tạo dung dịch Na[Al(OH)₄] trong suốt',
      activationCondition_en: 'Limited NaOH forms white Al(OH)₃ gel; excess NaOH redissolves into clear Na[Al(OH)₄]',
      mechanism_vi: 'Al(OH)₃ là hiđroxit lưỡng tính: vừa phản ứng với axit mạnh vừa nhận thêm phối tử OH⁻ từ kiềm mạnh dư tạo phức tan [Al(OH)₄]⁻.',
      mechanism_en: 'Amphoteric Al(OH)₃ gel accepts an additional OH⁻ ligand in excess strong base to form soluble tetrahydroxoaluminate [Al(OH)₄]⁻.',
      classification_vi: 'Kết tủa & Hòa tan hiđroxit lưỡng tính',
      classification_en: 'Amphoteric Hydroxide Cascade',
    },
  },
  {
    match: /hcl_naoh|h2so4_naoh|hno3_koh|neutralization/i,
    data: {
      reactionKey: 'neutralization',
      deltaH_kJ: -57.3,
      activationCondition_vi: 'Xảy ra tức thì ở nhiệt độ phòng; tỏa nhiệt chuẩn ΔH° ≈ −57.3 kJ/mol H₂O',
      activationCondition_en: 'Instantaneous at room temperature; standard neutralization enthalpy ΔH° ≈ −57.3 kJ/mol H₂O',
      mechanism_vi: 'Bản chất là sự kết hợp trực tiếp giữa proton H⁺ (H₃O⁺) của axit mạnh và ion OH⁻ của bazơ mạnh tạo phân tử H₂O điện li rất yếu, kèm nhiệt trung hòa đặc trưng.',
      mechanism_en: 'Direct proton transfer H₃O⁺ + OH⁻ → 2H₂O releasing ~57.3 kJ/mol of water formed.',
      classification_vi: 'Phản ứng trung hòa Axit – Bazơ',
      classification_en: 'Strong Acid–Base Neutralization',
    },
  },
  {
    match: /h2o2_mno2/i,
    data: {
      reactionKey: 'h2o2_mno2',
      deltaH_kJ: -196,
      activationCondition_vi: 'Cần xúc tác dị thể MnO₂ rắn (khối lượng MnO₂ được bảo toàn hoàn toàn sau phản ứng)',
      activationCondition_en: 'Requires solid MnO₂ heterogeneous catalyst (catalyst mass fully conserved)',
      mechanism_vi: 'Bề mặt MnO₂ tạo cơ chế trung gian oxi hóa – khử luân phiên hạ mạnh năng lượng hoạt hóa (từ 75 xuống ~58 kJ/mol), phân hủy nhanh 2H₂O₂ → 2H₂O + O₂↑ kèm tỏa nhiệt mạnh.',
      mechanism_en: 'Solid MnO₂ lowers the activation barrier from ~75 to ~58 kJ/mol via surface redox cycling, driving vigorous exothermic O₂↑ effervescence while leaving MnO₂ unchanged.',
      classification_vi: 'Phân hủy xúc tác dị thể (Sinh khí O₂)',
      classification_en: 'Heterogeneous Catalytic Decomposition',
    },
  },
  {
    match: /agno3_nacl|agno3_hcl|agcl/i,
    data: {
      reactionKey: 'agcl_precipitate',
      deltaH_kJ: -65.5,
      activationCondition_vi: 'Nhiệt độ phòng; kết tủa AgCl trắng vón cục sẽ sẫm tím dần ngoài ánh sáng mạnh (quang phân)',
      activationCondition_en: 'Room temperature; curdy white AgCl darkens gradually under strong light (photodecomposition)',
      mechanism_vi: 'Ag⁺ kết hợp Cl⁻ tạo mạng tinh thể lập phương AgCl cực ít tan (Ksp = 1.77×10⁻¹⁰) dạng vón cục trắng như sữa đông.',
      mechanism_en: 'Ag⁺ and Cl⁻ immediately form curdy white cubic AgCl (Ksp = 1.77×10⁻¹⁰), photosensitive to bright illumination.',
      classification_vi: 'Trao đổi ion tạo kết tủa halogenua bạc',
      classification_en: 'Silver Halide Precipitation',
    },
  },
];

export function lookupReactionScienceDetail(reactionId: string | undefined, equation?: string): ReactionScienceDetail | null {
  const hay = `${reactionId ?? ''} ${equation ?? ''}`;
  for (const entry of REACTION_SCIENCE_TABLE) {
    if (!entry.match.test(hay)) continue;
    if (entry.data.reactionKey === 'al_amphoteric' && reactionId) {
      const heat = aluminumReactionEnthalpy_J_mol(reactionId, 25);
      if (heat != null) return { ...entry.data, deltaH_kJ: Math.round(heat / 100) / 10 };
    }
    return entry.data;
  }
  return null;
}

const LIQUID_GAS_STRUCTURE_NOTES: Record<string, { bond_vi: string; bond_en: string; const_vi: string; const_en: string }> = {
  H2O: { bond_vi: 'Phân tử góc chữ V (104.5°), liên kết hiđro mạnh', bond_en: 'Bent polar molecule (104.5°), H-bonding', const_vi: 'ts = 100 °C · tnc = 0 °C · d = 1.00 g/mL', const_en: 'b.p. 100 °C · m.p. 0 °C · ρ = 1.00 g/mL' },
  HCl: { bond_vi: 'Axit mạnh điện li hoàn toàn H⁺ + Cl⁻', bond_en: 'Strong monoprotic acid (H⁺ + Cl⁻)', const_vi: 'M = 36.46 · khí tan rất mạnh trong nước', const_en: 'M = 36.46 · highly water-soluble gas' },
  H2SO4: { bond_vi: 'Axit 2 nấc cấu trúc tứ diện (S=O)₂(OH)₂', bond_en: 'Diprotic tetrahedral oxoacid', const_vi: 'M = 98.08 · đặc d = 1.84 g/mL, háo nước', const_en: 'M = 98.08 · conc. ρ = 1.84 g/mL' },
  HNO3: { bond_vi: 'Axit mạnh phẳng tam giác có tính oxi hóa cao', bond_en: 'Trigonal planar strong oxidizing acid', const_vi: 'M = 63.01 · N(+5) dễ khử thành NO₂ / NO', const_en: 'M = 63.01 · N(+5) strong oxidizer' },
  NaOH: { bond_vi: 'Bazơ mạnh điện li hoàn toàn Na⁺ + OH⁻', bond_en: 'Strong alkali electrolyte (Na⁺ + OH⁻)', const_vi: 'M = 40.00 · pH(1M) ≈ 14.0', const_en: 'M = 40.00 · pH(1M) ≈ 14.0' },
  KOH: { bond_vi: 'Bazơ mạnh điện li hoàn toàn K⁺ + OH⁻', bond_en: 'Strong alkali electrolyte (K⁺ + OH⁻)', const_vi: 'M = 56.11 · pH(1M) ≈ 14.0', const_en: 'M = 56.11 · pH(1M) ≈ 14.0' },
  'Ca(OH)2': { bond_vi: 'Bazơ mạnh ít tan (nước vôi trong bão hòa ~0.02 M)', bond_en: 'Sparingly soluble strong base (~0.02 M)', const_vi: 'M = 74.09 · pH ≈ 12.4 · nhận biết CO₂', const_en: 'M = 74.09 · pH ≈ 12.4 · CO₂ reagent' },
  CuSO4: { bond_vi: 'Phức bát diện [Cu(H₂O)₆]²⁺ hấp thụ đỏ → màu xanh lam', bond_en: 'Octahedral [Cu(H₂O)₆]²⁺ blue aqua complex', const_vi: 'M = 159.61 · E°(Cu²⁺/Cu) = +0.34 V', const_en: 'M = 159.61 · E°(Cu²⁺/Cu) = +0.34 V' },
  AgNO3: { bond_vi: 'Muối ion tan mạnh, ion Ag⁺ có tính oxi hóa cao', bond_en: 'Soluble ionic salt; strong oxidant Ag⁺', const_vi: 'M = 169.87 · E°(Ag⁺/Ag) = +0.80 V', const_en: 'M = 169.87 · E°(Ag⁺/Ag) = +0.80 V' },
  FeSO4: { bond_vi: 'Phức [Fe(H₂O)₆]²⁺ màu xanh lục nhạt, có tính khử', bond_en: 'Pale-green [Fe(H₂O)₆]²⁺ reducing complex', const_vi: 'M = 151.91 · dễ bị oxi hóa lên Fe³⁺', const_en: 'M = 151.91 · oxidizes readily to Fe³⁺' },
  FeCl3: { bond_vi: 'Ion Fe³⁺ thủy phân nhẹ tạo dung dịch vàng nâu', bond_en: 'Hydrolyzing Fe³⁺ amber-yellow solution', const_vi: 'M = 162.20 · E°(Fe³⁺/Fe²⁺) = +0.77 V', const_en: 'M = 162.20 · E°(Fe³⁺/Fe²⁺) = +0.77 V' },
  CO2: { bond_vi: 'Phân tử thẳng O=C=O không phân cực, nặng hơn KK', bond_en: 'Linear nonpolar O=C=O, denser than air', const_vi: 'M = 44.01 · d/KK = 1.52 · tan tạo H₂CO₃', const_en: 'M = 44.01 · d/air = 1.52 · weak acid gas' },
  H2: { bond_vi: 'Phân tử cộng hóa trị H–H nhẹ nhất, dễ cháy nổ', bond_en: 'Lightest covalent H–H gas; flammable 4–75%', const_vi: 'M = 2.02 · d/KK = 0.07 · tỉ lệ nổ 2H₂:1O₂', const_en: 'M = 2.02 · d/air = 0.07 · explosive 2:1 O₂' },
  O2: { bond_vi: 'Phân tử thuận từ O=O duy trì sự cháy & oxi hóa', bond_en: 'Paramagnetic O=O oxidizer supporting combustion', const_vi: 'M = 32.00 · d/KK = 1.10 · chiếm 21% KK', const_en: 'M = 32.00 · d/air = 1.10 · 21% of air' },
  NO2: { bond_vi: 'Phân tử gốc tự do góc 134° màu nâu đỏ độc', bond_en: 'Paramagnetic radical gas (134°), red-brown toxic', const_vi: 'M = 46.01 · d/KK = 1.59 · cân bằng N₂O₄', const_en: 'M = 46.01 · d/air = 1.59 · 2NO₂ ⇌ N₂O₄' },
  NO: { bond_vi: 'Phân tử gốc tự do không màu, tự hóa nâu khi gặp O₂', bond_en: 'Colorless radical gas oxidizing instantaneously in air', const_vi: 'M = 30.01 · d/KK = 1.04 · 2NO+O₂→2NO₂', const_en: 'M = 30.01 · d/air = 1.04 · 2NO+O₂→2NO₂' },
  Cl2: { bond_vi: 'Phân tử Cl–Cl màu vàng lục, rất nặng và độc', bond_en: 'Heavy toxic yellow-green halogen Cl–Cl', const_vi: 'M = 70.90 · d/KK = 2.45 · oxi hóa mạnh', const_en: 'M = 70.90 · d/air = 2.45 · strong oxidizer' },
  NH3: { bond_vi: 'Chóp tam giác (107°), tan cực mạnh tạo bazơ yếu', bond_en: 'Trigonal pyramidal (107°), highly soluble weak base', const_vi: 'M = 17.03 · d/KK = 0.59 · tạo phức mạnh', const_en: 'M = 17.03 · d/air = 0.59 · strong ligand' },
  SO2: { bond_vi: 'Phân tử góc 119° mùi hắc, vừa khử vừa oxi hóa', bond_en: 'Bent pungent gas (119°), redox-amphoteric', const_vi: 'M = 64.07 · d/KK = 2.21 · làm mất màu Br₂', const_en: 'M = 64.07 · d/air = 2.21 · reduces Br₂' },
  H2S: { bond_vi: 'Phân tử góc mùi trứng thối, khử mạnh & tạo kết tủa sunfua', bond_en: 'Bent rotten-egg toxic gas; precipitates metal sulfides', const_vi: 'M = 34.08 · d/KK = 1.18 · CuS↓ đen', const_en: 'M = 34.08 · d/air = 1.18 · black CuS↓' },
  'Fe(OH)2': { bond_vi: 'Lớp brucit Fe(OH)₂ trắng xanh, rất nhạy O₂', bond_en: 'Brucite-layer Fe(OH)₂, highly air-sensitive', const_vi: 'M = 89.86 · Ksp = 4.9×10⁻¹⁷', const_en: 'M = 89.86 · Ksp = 4.9×10⁻¹⁷' },
  'Fe(OH)3': { bond_vi: 'Keo hiđroxit sắt(III) màu nâu đỏ gỉ sắt', bond_en: 'Rust-brown amorphous ferric hydroxide floc', const_vi: 'M = 106.87 · Ksp = 2.8×10⁻³⁹', const_en: 'M = 106.87 · Ksp = 2.8×10⁻³⁹' },
  'Cu(OH)2': { bond_vi: 'Keo tinh thể xanh lam, tan trong NH₃ & axit', bond_en: 'Sky-blue gelatinous hydroxide; soluble in NH₃/acid', const_vi: 'M = 97.56 · Ksp = 2.2×10⁻²⁰', const_en: 'M = 97.56 · Ksp = 2.2×10⁻²⁰' },
  PbI2: { bond_vi: 'Mạng lớp lục phương kiểu CdI₂ ánh vàng kim', bond_en: 'Hexagonal CdI₂-type layered golden platelets', const_vi: 'M = 461.01 · Ksp(25°C) = 9.8×10⁻⁹', const_en: 'M = 461.01 · Ksp(25°C) = 9.8×10⁻⁹' },
  AgCl: { bond_vi: 'Mạng lập phương kiểu NaCl vón cục trắng, nhạy sáng', bond_en: 'Cubic halite-type curdy white photosensitive solid', const_vi: 'M = 143.32 · Ksp = 1.77×10⁻¹⁰', const_en: 'M = 143.32 · Ksp = 1.77×10⁻¹⁰' },
};

export function getSubstanceScienceSummary(formula: string): SubstanceScienceSummary {
  const chem = findChemical(formula);
  const base = identifySpecies(formula).formula;
  const note = LIQUID_GAS_STRUCTURE_NOTES[formula] ?? LIQUID_GAS_STRUCTURE_NOTES[base];

  if (chem?.type === 'solid') {
    const mech = getSolidMechanicalProfile(formula);
    const ptPartsVi = [
      `M = ${chem.molarMass.toFixed(2)}`,
      mech.density_g_cm3 ? `d = ${mech.density_g_cm3} g/cm³` : chem.density ? `d = ${chem.density} g/cm³` : null,
      `Mohs ${mech.mohsHardness}`,
      mech.meltingPoint_c !== undefined ? `tnc = ${mech.meltingPoint_c} °C` : null,
    ].filter(Boolean);
    const ptPartsEn = [
      `M = ${chem.molarMass.toFixed(2)}`,
      mech.density_g_cm3 ? `ρ = ${mech.density_g_cm3} g/cm³` : chem.density ? `ρ = ${chem.density} g/cm³` : null,
      `Mohs ${mech.mohsHardness}`,
      mech.meltingPoint_c !== undefined ? `m.p. ${mech.meltingPoint_c} °C` : null,
    ].filter(Boolean);
    return {
      formula,
      name_vi: chem.name_vi,
      name_en: chem.name_en,
      molarMass: chem.molarMass,
      phaseLabel_vi: 'Rắn (s)',
      phaseLabel_en: 'Solid (s)',
      color: chem.color,
      crystalOrBond_vi: note?.bond_vi ?? `${mech.crystalSystem_vi} · ${mech.bondType_vi}`,
      crystalOrBond_en: note?.bond_en ?? `${mech.crystalSystem_en} · ${mech.bondType_en}`,
      physicalConstants_vi: note?.const_vi ?? ptPartsVi.join(' · '),
      physicalConstants_en: note?.const_en ?? ptPartsEn.join(' · '),
    };
  }

  const phaseVi = chem?.type === 'gas' ? 'Khí (g)' : chem?.type === 'liquid' ? 'Lỏng / DD (aq)' : 'Chất (s/aq)';
  const phaseEn = chem?.type === 'gas' ? 'Gas (g)' : chem?.type === 'liquid' ? 'Liquid / Aq' : 'Species';
  return {
    formula,
    name_vi: chem?.name_vi ?? formula,
    name_en: chem?.name_en ?? formula,
    molarMass: chem?.molarMass ?? 0,
    phaseLabel_vi: phaseVi,
    phaseLabel_en: phaseEn,
    color: chem?.color ?? '#94a3b8',
    crystalOrBond_vi: note?.bond_vi ?? (chem?.safetyNotes_vi || 'Hợp chất hóa học chuẩn'),
    crystalOrBond_en: note?.bond_en ?? (chem?.safetyNotes_en || 'Standard chemical compound'),
    physicalConstants_vi: note?.const_vi ?? (chem?.molarMass ? `M = ${chem.molarMass.toFixed(2)} g/mol${chem.ph !== undefined ? ` · pH ${chem.ph}` : ''}` : '—'),
    physicalConstants_en: note?.const_en ?? (chem?.molarMass ? `M = ${chem.molarMass.toFixed(2)} g/mol${chem.ph !== undefined ? ` · pH ${chem.ph}` : ''}` : '—'),
  };
}
