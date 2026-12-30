import { CHEMICAL_NAMING_INSTRUCTION } from '../chemistry/naming';
import {
  DEFAULT_GEMINI_MODEL,
  callWithGeminiFallback,
  generateContentWithModelFallback,
  getCandidateKeys,
  safeParseJson,
} from '../gemini/client';
import { getSharedCatalogIndex, normalizeFormula } from '../gemini/_sharedChemistry';

const QUERY_SYSTEM_PROMPT = `You are an elite Chemistry Professor and Virtual Lab AI Consultant.
Analyze the provided chemical reaction, scenario, or laboratory inquiry with deep scientific rigor, pedagogy, and practical laboratory precision.

Return ONLY a valid JSON object matching this schema:
{
  "equation": "Standard balanced chemical equation with state symbols",
  "reaction_type": "Primary reaction classification in requested language",
  "reactionType": "Primary reaction classification",
  "thermodynamics": {
    "deltaH": "Value with unit, e.g., -57.32 kJ/mol",
    "enthalpy_delta_h": "Value with unit",
    "deltaG": "Value with unit or spontaneity indicator",
    "gibbs_free_energy": "Value with unit",
    "isExothermic": boolean,
    "thermalNature": "Tỏa nhiệt / Thu nhiệt",
    "temperature_required": "Standard temperature or required activation temp"
  },
  "kinetics": {
    "rate_law": "Differential rate expression",
    "reaction_speed": "Relative rate description",
    "activationEnergy": "Estimated Ea in kJ/mol",
    "catalyst_needed": "Catalyst name or 'Không yêu cầu'"
  },
  "operational_procedure": {
    "step_by_step": ["Step 1 instructions", "Step 2 instructions"],
    "safety_precautions": ["Safety measure 1", "Safety measure 2"]
  },
  "explanation_vi": "Comprehensive explanation in Vietnamese with pedagogical insight",
  "explanation_en": "Comprehensive explanation in English with pedagogical insight",
  "score": 9.2,
  "pros": ["Thực hiện thí nghiệm bài bản", "Ghi nhận hiện tượng chính xác"],
  "improvements": ["Lưu ý an toàn hóa chất", "Đảm bảo cân bằng nồng độ"],
  "summary": "Đánh giá chi tiết thí nghiệm"
}

RULES:
- Return ONLY the JSON object without markdown code blocks.
- If language is Vietnamese ('vi'), all text explanations, procedures, and conditions MUST be in fluent Vietnamese.
- Ensure scientific accuracy with real physical chemistry values.`;

interface KnownProfile {
  match: string[];
  equation: string;
  type_vi: string;
  type_en: string;
  deltaH: string;
  deltaG: string;
  isExothermic: boolean;
  temp_vi: string;
  temp_en: string;
  rate_law: string;
  speed_vi: string;
  speed_en: string;
  ea: string;
  catalyst_vi: string;
  catalyst_en: string;
  steps_vi: string[];
  steps_en: string[];
  safety_vi: string[];
  safety_en: string[];
  explain_vi: string;
  explain_en: string;
}

const KNOWN_SCENARIOS: KnownProfile[] = [
  {
    match: ['kmno4', 'h2o2', 'h2so4'],
    equation: '2KMnO₄(aq) + 5H₂O₂(aq) + 3H₂SO₄(aq) → K₂SO₄(aq) + 2MnSO₄(aq) + 5O₂(g)↑ + 8H₂O(l)',
    type_vi: 'Phản ứng Oxi hóa – Khử mạnh trong môi trường axit',
    type_en: 'Acidic Redox Reaction (Permanganate + Peroxide)',
    deltaH: '-386.4 kJ/mol',
    deltaG: '-412.0 kJ/mol (Tự diễn biến mạnh)',
    isExothermic: true,
    temp_vi: 'Nhiệt độ phòng (20–25 °C)',
    temp_en: 'Room temperature (20–25 °C)',
    rate_law: 'v = k[MnO₄⁻][H₂O₂][H⁺] (tự xúc tác bởi Mn²⁺)',
    speed_vi: 'Rất nhanh, tự xúc tác',
    speed_en: 'Very fast, autocatalytic',
    ea: 'Ea ≈ 38 kJ/mol',
    catalyst_vi: 'Tự xúc tác bởi ion Mn²⁺ sinh ra',
    catalyst_en: 'Autocatalyzed by generated Mn²⁺',
    steps_vi: [
      '1. Axit hóa dung dịch KMnO₄ bằng H₂SO₄ loãng (không dùng HCl vì Cl⁻ bị oxi hóa tạo Cl₂).',
      '2. Nhỏ từ từ dung dịch H₂O₂ vào bình tam giác và lắc nhẹ.',
      '3. Quan sát dung dịch tím mất màu trong suốt đồng thời sủi bọt khí O₂ mạnh.',
    ],
    steps_en: [
      '1. Acidify KMnO₄ solution with dilute H₂SO₄ (avoid HCl to prevent Cl₂ evolution).',
      '2. Add H₂O₂ dropwise while swirling gently.',
      '3. Observe purple decolorization accompanied by vigorous O₂ gas evolution.',
    ],
    safety_vi: [
      'H₂O₂ 30% có tính ăn mòn và oxi hóa mạnh, đeo kính và găng tay nitrile.',
      'Không đậy kín nút bình khi khí O₂ thoát mạnh để tránh tăng áp suất đột ngột.',
    ],
    safety_en: [
      '30% H₂O₂ is corrosive and a strong oxidizer; wear goggles and gloves.',
      'Keep vessel unstoppered during rapid O₂ gas evolution.',
    ],
    explain_vi:
      'Mn(+7) trong MnO₄⁻ có thế khử chuẩn rất cao (E° = +1.51 V trong môi trường axit) nên oxi hóa O(-1) trong H₂O₂ thành O₂(0), còn Mn(+7) bị khử về Mn²⁺ không màu.',
    explain_en:
      'In acidic medium, MnO₄⁻ (E° = +1.51 V) oxidizes H₂O₂ to O₂ gas while being reduced to colorless Mn²⁺ ions.',
  },
  {
    match: ['kmno4', 'h2o2'],
    equation: '2KMnO₄(aq) + 3H₂O₂(aq) → 2MnO₂(s)↓ + 2KOH(aq) + 3O₂(g)↑ + 2H₂O(l)',
    type_vi: 'Oxi hóa – Khử & Xúc tác phân hủy H₂O₂ (môi trường trung tính/kiềm)',
    type_en: 'Neutral/Basic Redox & Catalytic H₂O₂ Decomposition',
    deltaH: '-294.0 kJ/mol (kèm phân hủy H₂O₂ -98.2 kJ/mol)',
    deltaG: '-325.0 kJ/mol (Tự diễn biến mãnh liệt)',
    isExothermic: true,
    temp_vi: 'Nhiệt độ phòng (25 °C) — tỏa nhiệt mạnh',
    temp_en: 'Room temperature (25 °C) — strongly exothermic',
    rate_law: 'v = k₁[MnO₄⁻][H₂O₂] + k₂[MnO₂][H₂O₂]',
    speed_vi: 'Rất nhanh, sủi bọt khí O₂ dày đặc và tỏa nhiệt',
    speed_en: 'Very rapid with dense O₂ effervescence and heat release',
    ea: 'Ea ≈ 32–42 kJ/mol (giảm mạnh nhờ MnO₂)',
    catalyst_vi: 'Kết tủa MnO₂ sinh ra tiếp tục xúc tác phân hủy H₂O₂ dư',
    catalyst_en: 'In-situ MnO₂ precipitate catalyzes excess H₂O₂ decomposition',
    steps_vi: [
      '1. Cho dung dịch KMnO₄ loãng vào bình tam giác dung tích lớn để tránh tràn bọt.',
      '2. Thêm từ từ H₂O₂ (30%) từng lượng nhỏ, mở nắp bình hoàn toàn.',
      '3. Quan sát dung dịch tím chuyển sang huyền phù nâu đen MnO₂, khí O₂ thoát mạnh kèm hơi nước nóng.',
    ],
    steps_en: [
      '1. Place dilute KMnO₄ in a wide Erlenmeyer flask to accommodate foam.',
      '2. Add 30% H₂O₂ cautiously in small aliquots with the vessel open.',
      '3. Observe brown-black MnO₂ formation, rapid O₂ evolution, and exothermic steam.',
    ],
    safety_vi: [
      'Phản ứng với H₂O₂ 30% tỏa nhiệt lớn, có thể phun sương nóng — tuyệt đối không đậy kín nút cao su.',
      'Tránh để H₂O₂ 30% tiếp xúc da (gây bỏng trắng da) và giữ KMnO₄ tránh xa chất hữu cơ dễ cháy.',
    ],
    safety_en: [
      'Reaction with 30% H₂O₂ is strongly exothermic and may eject hot mist; never seal the flask.',
      'Wear splash goggles and gloves; avoid skin contact with concentrated peroxide.',
    ],
    explain_vi:
      'Trong môi trường trung tính, KMnO₄ oxi hóa H₂O₂ tạo khí O₂ và kết tủa MnO₂ nâu đen, đồng thời giải phóng OH⁻ làm tăng pH dung dịch. Bản thân MnO₂ tạo thành lại là chất xúc tác cực mạnh đẩy nhanh quá trình phân hủy 2H₂O₂ → 2H₂O + O₂↑. Nếu có thuốc nhuộm hữu cơ (như Indigo Carmine), hệ oxi hóa mạnh sẽ làm phai màu chỉ thị.',
    explain_en:
      'In neutral media, KMnO₄ oxidizes H₂O₂ to O₂ gas and brown-black MnO₂ precipitate while generating OH⁻. The formed MnO₂ immediately catalyzes further decomposition of excess H₂O₂ → 2H₂O + O₂↑.',
  },
  {
    match: ['hcl', 'naoh'],
    equation: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)',
    type_vi: 'Phản ứng Trung hòa Axit mạnh – Bazơ mạnh',
    type_en: 'Strong Acid – Strong Base Neutralization',
    deltaH: '-57.32 kJ/mol',
    deltaG: '-79.9 kJ/mol (Tự diễn biến hoàn toàn)',
    isExothermic: true,
    temp_vi: 'Nhiệt độ phòng (25 °C)',
    temp_en: 'Room temperature (25 °C)',
    rate_law: 'v = k[H⁺][OH⁻] (giới hạn khuếch tán, k ≈ 1.4×10¹¹ L/mol·s)',
    speed_vi: 'Tức thời (giới hạn khuếch tán)',
    speed_en: 'Instantaneous (diffusion-controlled)',
    ea: 'Ea ≈ 0–12 kJ/mol',
    catalyst_vi: 'Không yêu cầu xúc tác',
    catalyst_en: 'No catalyst required',
    steps_vi: [
      '1. Lấy dung dịch HCl vào bình tam giác, thêm 2 giọt phenolphthalein hoặc đo bằng đầu dò pH.',
      '2. Nhỏ dung dịch NaOH từ buret xuống và khuấy đều.',
      '3. Ghi nhận bước nhảy pH tại điểm tương đương (pH = 7.00 ở 25 °C) và nhiệt độ tăng nhẹ.',
    ],
    steps_en: [
      '1. Place HCl in a flask with 2 drops of phenolphthalein or a pH probe.',
      '2. Titrate slowly with NaOH while swirling.',
      '3. Record the sharp equivalence point at pH 7.00 (25 °C) and slight warming.',
    ],
    safety_vi: [
      'HCl và NaOH đều gây ăn mòn da và mắt; mang kính bảo hộ và găng tay.',
    ],
    safety_en: [
      'Both HCl and NaOH are corrosive; wear eye protection and gloves.',
    ],
    explain_vi:
      'Bản chất là sự kết hợp H⁺ + OH⁻ → H₂O giải phóng 57.32 kJ/mol ở điều kiện chuẩn 25 °C. Ion Na⁺ và Cl⁻ là ion khán giả ở lại trong dung dịch.',
    explain_en:
      'Net ionic reaction is H⁺ + OH⁻ → H₂O releasing 57.32 kJ/mol at 25 °C, with Na⁺ and Cl⁻ remaining as spectator ions.',
  },
];

function cleanSubstanceTokens(substances: unknown): string[] {
  if (!Array.isArray(substances)) return [];
  return substances
    .map((s) => String(s ?? '').replace(/\s*\([^)]*\)/g, '').trim())
    .filter(Boolean);
}

function getDeterministicAnalysis(params: any) {
  const { equation, substances, userQuestion, temperature_c = 25, isHeated = false, lang = "vi" } = params;
  const isVi = lang !== "en";
  const cleanedList = cleanSubstanceTokens(substances);
  const normSet = new Set(cleanedList.map((s) => normalizeFormula(s).toLowerCase()));
  const nonWater = cleanedList.filter((s) => normalizeFormula(s).toLowerCase() !== 'h2o');
  const subStr = nonWater.length ? nonWater.join(" + ") : cleanedList.join(" + ") || equation || "H2O";

  // 1. Check curated high-detail laboratory scenarios
  for (const scenario of KNOWN_SCENARIOS) {
    if (scenario.match.every((token) => normSet.has(token))) {
      let qaVi = scenario.explain_vi;
      let qaEn = scenario.explain_en;
      if (userQuestion) {
        const qLow = String(userQuestion).toLowerCase();
        if (/nhiệt|đun|nóng|heat|temp/.test(qLow)) {
          qaVi = `Về câu hỏi "${userQuestion}": ${scenario.explain_vi} Nhiệt độ hiện tại là ${Number(temperature_c).toFixed(1)} °C; điều kiện nhiệt độ tiêu chuẩn là ${scenario.temp_vi} (ΔH = ${scenario.deltaH}).`;
        } else if (/an toàn|nguy hiểm|nổ|áp suất|safe|danger/.test(qLow)) {
          qaVi = `Về an toàn cho câu hỏi "${userQuestion}": ${scenario.safety_vi.join(' ')}`;
        } else if (/ph|màu|hiện tượng|dư|excess|color/.test(qLow)) {
          qaVi = `Phân tích cho "${userQuestion}": Phương trình chính là ${scenario.equation}. ${scenario.explain_vi}`;
        } else {
          qaVi = `Trả lời "${userQuestion}": ${scenario.explain_vi} (ΔH = ${scenario.deltaH}, tốc độ: ${scenario.speed_vi}).`;
        }
        qaEn = `Regarding "${userQuestion}": ${scenario.explain_en} (ΔH = ${scenario.deltaH}, kinetics: ${scenario.speed_en}).`;
      }
      return {
        source: 'local-engine',
        equation: scenario.equation,
        reaction_type: isVi ? scenario.type_vi : scenario.type_en,
        reactionType: isVi ? scenario.type_vi : scenario.type_en,
        thermodynamics: {
          deltaH: scenario.deltaH,
          enthalpy_delta_h: scenario.deltaH,
          deltaG: scenario.deltaG,
          gibbs_free_energy: scenario.deltaG,
          isExothermic: scenario.isExothermic,
          thermalNature: scenario.isExothermic ? (isVi ? 'Tỏa nhiệt' : 'Exothermic') : (isVi ? 'Thu nhiệt' : 'Endothermic'),
          temperature_required: isVi ? scenario.temp_vi : scenario.temp_en,
        },
        kinetics: {
          rate_law: scenario.rate_law,
          reaction_speed: isVi ? scenario.speed_vi : scenario.speed_en,
          activationEnergy: scenario.ea,
          catalyst_needed: isVi ? scenario.catalyst_vi : scenario.catalyst_en,
        },
        operational_procedure: {
          step_by_step: isVi ? scenario.steps_vi : scenario.steps_en,
          safety_precautions: isVi ? scenario.safety_vi : scenario.safety_en,
        },
        explanation_vi: qaVi,
        explanation_en: qaEn,
        score: 9.2,
        pros: [
          isVi ? "Xác định đúng cặp chất phản ứng và phương trình cân bằng" : "Identified active reactants and balanced stoichiometry",
        ],
        improvements: isVi ? scenario.safety_vi : scenario.safety_en,
        summary: isVi ? `Phân tích hóa lý cho hệ ${subStr}.` : `Physical chemistry analysis for ${subStr}.`,
      };
    }
  }

  // 2. Try matching against the shared ChemDex reaction catalog
  try {
    const idx = getSharedCatalogIndex();
    if (idx && nonWater.length > 0) {
      const resolved = nonWater.map((s) => idx.resolve(s)).filter(Boolean) as string[];
      if (resolved.length > 0) {
        const key = [...new Set(resolved)].sort().join('|');
        const exact = idx.byReactants.get(key)?.[0];
        let matched = exact;
        if (!matched && resolved.length >= 2) {
          for (let i = 0; i < resolved.length && !matched; i++) {
            for (let j = i + 1; j < resolved.length && !matched; j++) {
              const pairKey = [resolved[i], resolved[j]].sort().join('|');
              matched = idx.byReactants.get(pairKey)?.[0];
            }
          }
        }
        if (matched) {
          const gases = (matched.effects?.gases ?? []).join(', ');
          const solids = (matched.effects?.solids ?? []).join(', ');
          const needsHeat = matched.conditions?.activation === 'heating' || matched.family === 'thermal';
          return {
            source: 'local-engine',
            equation: matched.equation,
            reaction_type: matched.topic_vi || matched.family,
            reactionType: matched.topic_vi || matched.family,
            thermodynamics: {
              deltaH: needsHeat ? 'ΔH > 0 (cần cấp nhiệt)' : 'Tỏa nhiệt / phụ thuộc nồng độ',
              enthalpy_delta_h: needsHeat ? 'ΔH > 0 (cần cấp nhiệt)' : 'Phụ thuộc điều kiện mẫu',
              deltaG: 'ΔG < 0 ở điều kiện phản ứng thuận lợi',
              gibbs_free_energy: 'ΔG < 0 (thuận lợi theo chiều viết)',
              isExothermic: !needsHeat,
              thermalNature: needsHeat ? (isVi ? 'Thu nhiệt / Cần gia nhiệt' : 'Endothermic') : (isVi ? 'Tỏa nhiệt' : 'Exothermic'),
              temperature_required: matched.conditions?.description_vi || `${temperature_c}°C`,
            },
            kinetics: {
              rate_law: `v = k·${matched.reactants.map((r: any) => `[${r.formula}]`).join('')}`,
              reaction_speed: needsHeat
                ? isVi ? 'Cần gia nhiệt để vượt năng lượng hoạt hóa' : 'Requires heating for activation'
                : isVi ? 'Diễn ra ở nhiệt độ phòng khi tiếp xúc đủ pha' : 'Proceeds at room temperature',
              activationEnergy: needsHeat ? 'Ea ≈ 60–120 kJ/mol' : 'Ea ≈ 15–45 kJ/mol',
              catalyst_needed: matched.conditions?.catalyst || (isVi ? 'Không yêu cầu xúc tác' : 'No catalyst required'),
            },
            operational_procedure: {
              step_by_step: [
                `1. Chuẩn bị các chất tham gia: ${matched.reactants.map((r: any) => `${r.formula}(${r.phase})`).join(', ')}.`,
                `2. Đảm bảo điều kiện: ${matched.conditions?.description_vi}`,
                `3. Theo dõi hiện tượng: ${matched.observation_vi}${gases ? ` (Khí thoát: ${gases})` : ''}${solids ? ` (Pha rắn: ${solids})` : ''}.`,
              ],
              safety_precautions: [
                matched.safety_vi || (isVi ? 'Đeo kính bảo hộ, găng tay và thao tác cẩn thận.' : 'Wear goggles and gloves.'),
              ],
            },
            explanation_vi: userQuestion
              ? `Phân tích câu hỏi "${userQuestion}" dựa trên kho ChemDex (${matched.equation}): ${matched.explanation_vi} Điều kiện: ${matched.conditions?.description_vi}`
              : `${matched.explanation_vi} Hiện tượng: ${matched.observation_vi}`,
            explanation_en: `${matched.equation}. ${matched.explanation_vi}`,
            score: 9.0,
            pros: [isVi ? 'Khớp chính xác với kho phản ứng chuẩn ChemDex' : 'Matched verified ChemDex reaction catalog'],
            improvements: [isVi ? 'Kiểm tra tỉ lệ mol chất giới hạn và điều kiện nhiệt độ' : 'Verify limiting reagent and temperature'],
            summary: `${matched.title_vi}: ${matched.equation}`,
          };
        }
      }
    }
  } catch {
    // proceed to generic deterministic fallback
  }

  return {
    source: 'local-engine',
    equation: equation || subStr,
    reaction_type: isVi ? "Hệ hỗn hợp hóa học / Phản ứng dung dịch" : "Chemical Mixture / Reaction",
    reactionType: isVi ? "Hệ hỗn hợp hóa học / Phản ứng dung dịch" : "Chemical Mixture / Reaction",
    thermodynamics: {
      deltaH: isHeated ? "ΔH phụ thuộc cân bằng nhiệt" : "ΔH ≈ 0 kJ/mol (chưa có phản ứng chính xác định)",
      enthalpy_delta_h: isHeated ? "ΔH > 0 (đang cấp nhiệt)" : "ΔH ≈ 0 kJ/mol",
      deltaG: "ΔG phụ thuộc hoạt độ và nhiệt độ mẫu",
      gibbs_free_energy: "ΔG = ΔH - TΔS",
      isExothermic: !isHeated,
      thermalNature: isHeated ? (isVi ? "Đang gia nhiệt" : "Heated") : (isVi ? "Ổn định ở nhiệt độ phòng" : "Ambient"),
      temperature_required: `${Number(temperature_c).toFixed(1)}°C`,
    },
    kinetics: {
      rate_law: "v = k·∏[Aᵢ]^αᵢ",
      reaction_speed: isVi ? "Phụ thuộc nồng độ, khuấy trộn và nhiệt độ" : "Depends on concentration, mixing, and temperature",
      activationEnergy: "Ea tùy bản chất liên kết",
      catalyst_needed: isVi ? "Không yêu cầu xúc tác" : "No catalyst required",
    },
    operational_procedure: {
      step_by_step: isVi
        ? [
            `1. Kiểm tra định lượng các chất hiện có trong bình: ${subStr}.`,
            "2. Khuấy đều hoặc điều chỉnh nhiệt độ nếu cần kích hoạt phản ứng.",
            "3. Quan sát biến đổi pH, nhiệt độ, màu sắc, kết tủa hoặc khí thoát ra trên bảng thông số.",
          ]
        : [
            `1. Verify measured quantities of present reagents: ${subStr}.`,
            "2. Swirl gently or apply controlled heat if activation is required.",
            "3. Monitor pH, temperature, color, precipitate, or gas evolution in the telemetry panel.",
          ],
      safety_precautions: isVi
        ? [
            "Đeo kính bảo hộ và găng tay trong suốt quá trình thao tác.",
            "Không đậy kín nút bình khi có khả năng sinh khí hoặc gia nhiệt.",
          ]
        : [
            "Wear safety goggles and lab gloves throughout the operation.",
            "Keep the vessel unsealed when heating or evolving gas.",
          ],
    },
    explanation_vi: userQuestion
      ? `Phân tích cục bộ cho câu hỏi "${userQuestion}" với hỗn hợp ${subStr} ở ${Number(temperature_c).toFixed(1)} °C: Hiện máy chủ đang dùng bộ suy luận hóa lý cục bộ ChemDex. Hãy kiểm tra cân bằng điện tích, độ tan và điều kiện nhiệt độ/xúc tác của từng cấu tử.`
      : `Hệ gồm ${subStr} ở ${Number(temperature_c).toFixed(1)} °C. Kiểm tra pH, lực ion, áp suất hơi và hoạt độ dung dịch ngay trong bảng Thông tin bình.`,
    explanation_en: `Mixture of ${subStr} at ${Number(temperature_c).toFixed(1)} °C analyzed via ChemDex local physical-chemistry engine.`,
    score: 8.8,
    pros: [
      isVi ? "Thao tác phòng thí nghiệm đúng quy trình" : "Standard lab procedures followed",
      isVi ? "Ghi nhận đầy đủ thông số nồng độ và nhiệt độ" : "Parameters recorded accurately",
    ],
    improvements: [
      isVi ? "Tuân thủ bảo hộ cá nhân khi tiếp xúc hóa chất" : "Ensure PPE is always used",
    ],
    summary: isVi
      ? `Báo cáo thí nghiệm hợp lệ cho hệ ${subStr}.`
      : `Valid laboratory experiment report for ${subStr}.`,
  };
}

export default async function handler(req: any, res: any) {
  const isNode = Boolean(res && typeof res.status === "function");

  if (req.method === "OPTIONS") {
    if (isNode) return res.status(204).end();
    return new Response(null, { status: 204 });
  }

  if (req.method !== "POST") {
    if (isNode) return res.status(405).json({ error: "Method not allowed" });
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: any = {};
  try {
    if (req.body) {
      body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    } else if (typeof req.json === "function") {
      body = await req.json();
    }
  } catch {
    body = {};
  }

  const { equation, substances, userQuestion, temperature_c = 25, isHeated = false, lang = "vi" } = body;
  const fallback = getDeterministicAnalysis({ equation, substances, userQuestion, temperature_c, isHeated, lang });

  if (!getCandidateKeys().length) {
    if (isNode) return res.status(200).json(fallback);
    return new Response(JSON.stringify(fallback), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const prompt = `Analyze this chemical scenario in detail:
Equation / Substances: ${equation || (Array.isArray(substances) ? substances.join(" + ") : "N/A")}
Current Temperature: ${temperature_c}°C (Heated by burner: ${isHeated ? "Yes" : "No"})
User Specific Question: ${
      userQuestion ||
      "Cung cấp phân tích chi tiết thông số nhiệt động học, động học, điều kiện phản ứng và các bước thao tác phòng thí nghiệm chuẩn."
    }
Language: ${lang === "en" ? "English" : "Vietnamese"}.`;

    const response = await callWithGeminiFallback((ai) =>
      generateContentWithModelFallback(
        ai,
        process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
        () => ({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: {
            abortSignal: AbortSignal.timeout(25000),
            systemInstruction: QUERY_SYSTEM_PROMPT + '\n' + CHEMICAL_NAMING_INSTRUCTION,
            responseMimeType: "application/json",
          },
        })
      )
    );

    const text = response?.text;
    const parsed = safeParseJson(text);
    if (!parsed || typeof parsed !== "object") {
      if (isNode) return res.status(200).json(fallback);
      return new Response(JSON.stringify(fallback), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const result = {
      ...fallback,
      ...parsed,
      source: 'gemini',
      equation: parsed.equation || fallback.equation,
      reaction_type: parsed.reaction_type || parsed.reactionType || fallback.reaction_type,
      reactionType: parsed.reactionType || parsed.reaction_type || fallback.reactionType,
      thermodynamics: {
        ...fallback.thermodynamics,
        ...parsed.thermodynamics,
      },
      kinetics: {
        ...fallback.kinetics,
        ...parsed.kinetics,
      },
      operational_procedure: {
        ...fallback.operational_procedure,
        ...parsed.operational_procedure,
      },
      explanation_vi: parsed.explanation_vi || parsed.detailedAnswer || fallback.explanation_vi,
      explanation_en: parsed.explanation_en || parsed.detailedAnswer || fallback.explanation_en,
    };

    if (isNode) return res.status(200).json(result);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.warn("[/api/experiment/ai-query] Falling back to local engine:", err?.message || err);
    if (isNode) return res.status(200).json(fallback);
    return new Response(JSON.stringify(fallback), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }
}
