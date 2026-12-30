import {
  DEFAULT_GEMINI_MODEL,
  callWithGeminiFallback,
  generateContentWithModelFallback,
  getCandidateKeys,
  safeParseJson,
} from '../gemini/client';
import { conservedEquation } from '../gemini/_sharedChemistry';

function buildDeterministicReview(report: any, lang: 'vi' | 'en') {
  const isVi = lang !== 'en';
  const pros: string[] = [];
  const improvements: string[] = [];
  let score = 5.5;

  const hasTitle = Boolean(report?.experimentTitle?.trim());
  const hasObjective = Boolean(report?.objective?.trim());
  const hasApparatus = Boolean(report?.apparatus?.trim());
  const hasObs = Boolean(report?.observations?.trim());
  const hasEq = Boolean(report?.chemicalEquation?.trim());
  const hasIonic = Boolean(report?.ionicEquation?.trim());
  const hasConclusion = Boolean(report?.conclusion?.trim());

  if (hasTitle && hasObjective) {
    score += 0.7;
    pros.push(isVi ? 'Nêu rõ tên bài thực hành và mục đích thí nghiệm.' : 'Clear experiment title and objective.');
  } else {
    improvements.push(isVi ? 'Bổ sung mục tiêu/giả thuyết thí nghiệm cụ thể hơn.' : 'Add a specific hypothesis and objective.');
  }

  if (hasApparatus) {
    score += 0.6;
    pros.push(isVi ? 'Liệt kê dụng cụ và hóa chất rõ ràng.' : 'Apparatus and reagents clearly listed.');
  } else {
    improvements.push(isVi ? 'Ghi đầy đủ dụng cụ, dung tích và hóa chất đã dùng.' : 'List glassware capacities and reagents.');
  }

  if (hasObs && report.observations.trim().length >= 20) {
    score += 1.0;
    pros.push(isVi ? 'Ghi nhận hiện tượng và số liệu đo đạc chi tiết.' : 'Detailed observations and measurements recorded.');
  } else {
    improvements.push(isVi ? 'Bổ sung thêm số liệu định lượng (thể tích, nhiệt độ, pH, kết tủa/khí).' : 'Include quantitative data (volume, temperature, pH, color).');
  }

  if (hasEq) {
    const balanced = conservedEquation(report.chemicalEquation);
    if (balanced) {
      score += 1.2;
      pros.push(isVi ? 'Phương trình hóa học phân tử cân bằng đúng bảo toàn nguyên tử.' : 'Molecular equation is properly balanced.');
    } else {
      score += 0.4;
      improvements.push(isVi ? 'Kiểm tra lại hệ số cân bằng và ký hiệu trạng thái trong phương trình phân tử.' : 'Verify stoichiometry and balancing of the molecular equation.');
    }
  } else {
    improvements.push(isVi ? 'Viết đầy đủ phương trình hóa học phân tử của phản ứng.' : 'Provide the balanced molecular chemical equation.');
  }

  if (hasIonic) {
    score += 0.5;
    pros.push(isVi ? 'Có phân tích phương trình ion rút gọn.' : 'Included net ionic equation.');
  } else {
    improvements.push(isVi ? 'Bổ sung phương trình ion rút gọn nếu phản ứng xảy ra trong dung dịch.' : 'Add net ionic equation for aqueous reactions.');
  }

  if (hasConclusion && report.conclusion.trim().length >= 15) {
    score += 0.5;
    pros.push(isVi ? 'Rút ra kết luận khoa học mạch lạc.' : 'Clear scientific conclusion provided.');
  } else {
    improvements.push(isVi ? 'Viết phần thảo luận/kết luận liên hệ hiện tượng với bản chất phản ứng.' : 'Connect observations to chemical principles in the conclusion.');
  }

  if (!pros.length) {
    pros.push(isVi ? 'Đã bắt đầu lập biên bản thí nghiệm.' : 'Started documenting the laboratory report.');
  }
  if (!improvements.length) {
    improvements.push(isVi ? 'Có thể đính kèm thêm đánh giá sai số và lưu ý an toàn.' : 'Consider adding error analysis and safety remarks.');
  }

  const clamped = Math.round(Math.min(10, Math.max(0, score)) * 10) / 10;
  const summary = isVi
    ? `Báo cáo đạt ${clamped}/10 điểm theo khung đánh giá thực hành Hóa học ChemDex. ${pros[0]} ${improvements[0]}`
    : `Report scored ${clamped}/10 on the ChemDex laboratory rubric. ${pros[0]} ${improvements[0]}`;

  return {
    score: clamped,
    pros: pros.slice(0, 6),
    improvements: improvements.slice(0, 6),
    summary,
  };
}

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body: any = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    return res.status(400).json({ error: 'JSON không hợp lệ.' });
  }

  const lang: 'vi' | 'en' = body.lang === 'en' ? 'en' : 'vi';
  const report = body.report;
  if (!report || typeof report !== 'object') {
    return res.status(400).json({ error: 'Thiếu dữ liệu báo cáo.' });
  }

  const fallback = buildDeterministicReview(report, lang);

  if (!getCandidateKeys().length) {
    return res.status(200).json(fallback);
  }

  try {
    const prompt = `Grade this chemistry lab report strictly as JSON matching {"score": number (0..10), "pros": string[], "improvements": string[], "summary": string}.
Language: ${lang === 'en' ? 'English' : 'Vietnamese'}.
Report:
${JSON.stringify(report, null, 2)}`;

    const response = await callWithGeminiFallback((ai) =>
      generateContentWithModelFallback(ai, process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL, () => ({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          abortSignal: AbortSignal.timeout(25000),
          systemInstruction:
            'You are a chemistry laboratory teacher grading a student lab worksheet. Return ONLY valid JSON with keys score (0-10), pros (1-4 items), improvements (1-4 items), summary (concise paragraph).',
          responseMimeType: 'application/json',
          temperature: 0.2,
          maxOutputTokens: 900,
        },
      }))
    );

    const parsed = safeParseJson(response?.text);
    if (
      parsed &&
      typeof parsed.score === 'number' &&
      Number.isFinite(parsed.score) &&
      Array.isArray(parsed.pros) &&
      Array.isArray(parsed.improvements) &&
      typeof parsed.summary === 'string' &&
      parsed.summary.trim()
    ) {
      return res.status(200).json({
        score: Math.round(Math.min(10, Math.max(0, parsed.score)) * 10) / 10,
        pros: parsed.pros.filter((x: unknown) => typeof x === 'string' && x.trim()).slice(0, 6),
        improvements: parsed.improvements.filter((x: unknown) => typeof x === 'string' && x.trim()).slice(0, 6),
        summary: parsed.summary.trim().slice(0, 1900),
      });
    }
    return res.status(200).json(fallback);
  } catch (err: any) {
    console.warn('[/api/experiment/report-review] Using deterministic rubric:', err?.message || err);
    return res.status(200).json(fallback);
  }
}
