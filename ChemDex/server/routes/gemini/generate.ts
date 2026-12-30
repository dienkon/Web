import { CHEMICAL_NAMING_INSTRUCTION } from '../chemistry/naming';
import {
  DEFAULT_GEMINI_MODEL,
  callWithGeminiFallback,
  generateContentWithModelFallback,
  getCandidateKeys,
  publicGeminiFailure,
} from './client';

const windows = new Map<string, { count: number; until: number }>();

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Chỉ hỗ trợ POST.' } });
  }

  const address = String(req.headers?.['x-forwarded-for'] ?? 'unknown').split(',')[0];
  const now = Date.now();
  const window = windows.get(address);
  if (window && window.until > now && window.count >= 25) {
    return res.status(429).json({
      error: { message: 'Đã đạt giới hạn yêu cầu. Vui lòng thử lại sau.' },
    });
  }
  if (window && window.until > now) window.count++;
  else windows.set(address, { count: 1, until: now + 60000 });
  if (windows.size > 1000) {
    for (const [key, value] of windows) {
      if (value.until < now) windows.delete(key);
    }
  }

  let body: any;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: { message: 'JSON không hợp lệ.' } });
  }

  if (!body || !Array.isArray(body.contents) || JSON.stringify(body).length > 28000) {
    return res.status(400).json({ error: { message: 'Nội dung trống hoặc vượt quá giới hạn.' } });
  }

  const personal = String(req.headers?.['x-user-api-key'] ?? '').trim();
  const candidateKeys = getCandidateKeys(personal);
  if (!candidateKeys.length) {
    return res.status(503).json({
      error: {
        message: 'Trợ lý AI chưa được cấu hình GEMINI_API_KEY trên máy chủ. Bạn có thể nhập API Key cá nhân hoặc dùng mô phỏng offline.',
      },
    });
  }

  const headerModel = String(req.headers?.['x-gemini-model'] ?? '').trim();
  const preferredModel =
    personal && /^gemini-[a-zA-Z0-9._-]+$/.test(headerModel)
      ? headerModel
      : process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  try {
    const result = await callWithGeminiFallback(
      (ai) =>
        generateContentWithModelFallback(ai, preferredModel, () => ({
          contents: body.contents,
          config: {
            abortSignal: AbortSignal.timeout(25000),
            systemInstruction: CHEMICAL_NAMING_INSTRUCTION,
            temperature:
              typeof body.generationConfig?.temperature === 'number'
                ? Math.max(0, Math.min(1, body.generationConfig.temperature))
                : 0.2,
            maxOutputTokens: Math.max(
              32,
              Math.min(2048, Number(body.generationConfig?.maxOutputTokens) || 1200)
            ),
          },
        })),
      personal
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      candidates: [{ content: { parts: [{ text: result.text ?? '' }] } }],
    });
  } catch (error: any) {
    const failure = publicGeminiFailure(error);
    return res.status(failure.status).json({
      error: { message: failure.error },
    });
  }
}
