import { CHEMICAL_NAMING_INSTRUCTION } from '../chemistry/naming';
import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export const GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

const clientCache = new Map<string, GoogleGenAI>();

export function publicGeminiFailure(error: any) {
  const status = Number(error?.status ?? error?.code);
  const message = String(error?.message ?? '');
  if ([401, 403].includes(status) || /UNAUTHENTICATED|API key not valid|API_KEY_INVALID|ACCESS_TOKEN_TYPE_UNSUPPORTED/i.test(message)) {
    return { status: 503, error: 'Khóa AI trên máy chủ không hợp lệ hoặc chưa được cấp quyền. Cần kiểm tra GEMINI_API_KEY trong cấu hình Vercel.' };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)) {
    return { status: 429, error: 'Dịch vụ AI đang hết hạn mức tạm thời. Vui lòng thử lại sau ít phút.' };
  }
  if (status === 504 || ['AbortError', 'TimeoutError'].includes(error?.name) || /timed out|timeout|aborted/i.test(message)) {
    return { status: 504, error: 'Dịch vụ AI phản hồi quá lâu. Vui lòng thử lại.' };
  }
  if (/Thiếu cấu hình AI|Thiếu GEMINI_API_KEY/i.test(message)) {
    return { status: 503, error: 'Máy chủ chưa cấu hình GEMINI_API_KEY hoặc GOOGLE_API_KEY trên Vercel.' };
  }
  return { status: 502, error: 'Chưa kết nối được dịch vụ AI. Vui lòng thử lại sau.' };
}

function isValidApiKey(value?: string): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.length >= 16 &&
    trimmed !== "MY_GEMINI_API_KEY" &&
    !trimmed.toLowerCase().includes("placeholder") &&
    !trimmed.toLowerCase().includes("your_")
  );
}

export function getCandidateKeys(extraKey?: string): string[] {
  const keys: string[] = [];
  const push = (val?: string) => {
    if (isValidApiKey(val) && !keys.includes(val.trim())) {
      keys.push(val.trim());
    }
  };

  push(extraKey);
  push(process.env.GEMINI_API_KEY);
  push(process.env.GOOGLE_API_KEY);

  const multiKeys = process.env.GEMINI_API_KEYS || process.env.GOOGLE_API_KEYS || '';
  if (multiKeys) {
    for (const part of multiKeys.split(/[,;\n\r]+/)) {
      push(part);
    }
  }
  return keys;
}

export function getPreferredModel(override?: string): string {
  const candidate = (override || process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  if (/^gemini-[a-zA-Z0-9._-]+$/.test(candidate)) {
    return candidate;
  }
  return DEFAULT_GEMINI_MODEL;
}

export function getGeminiClient(specificKey?: string): GoogleGenAI {
  const apiKey = specificKey?.trim() || getCandidateKeys()[0];
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY.");
  }

  let client = clientCache.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({ apiKey });
    clientCache.set(apiKey, client);
  }
  return client;
}

export async function callWithGeminiFallback<T>(
  fn: (ai: GoogleGenAI, key: string) => Promise<T>,
  extraKey?: string
): Promise<T> {
  const candidateKeys = getCandidateKeys(extraKey);
  if (!candidateKeys.length) throw new Error("Thiếu cấu hình AI trên máy chủ.");
  let lastError: any = null;

  for (let i = 0; i < candidateKeys.length; i++) {
    const key = candidateKeys[i];
    const client = getGeminiClient(key);
    try {
      return await fn(client, key);
    } catch (err: any) {
      lastError = err;
      const status = Number(err?.status ?? err?.code);
      const msg = String(err?.message || err);
      console.warn(`[Gemini Key #${i + 1} Warning]: status=${status || 'err'} ${msg.slice(0, 140)}`);

      const canTryNextKey =
        i < candidateKeys.length - 1 &&
        ([401, 403, 429, 500, 503].includes(status) ||
          /UNAUTHENTICATED|ACCESS_TOKEN_TYPE_UNSUPPORTED|API key not valid|API_KEY_INVALID|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg));

      if (canTryNextKey) {
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

export async function generateContentWithModelFallback(
  ai: GoogleGenAI,
  preferredModel: string,
  paramsFactory: (modelName: string) => any,
  fallbackModels = GEMINI_MODELS
): Promise<any> {
  const primary = getPreferredModel(preferredModel);
  const modelsToTry = [
    primary,
    ...fallbackModels.filter((m) => m !== primary),
  ];

  let lastError: any = null;
  for (const model of modelsToTry) {
    try {
      const params = paramsFactory(model);
      params.config = {
        ...params.config,
        systemInstruction: [params.config?.systemInstruction, CHEMICAL_NAMING_INSTRUCTION]
          .filter(Boolean)
          .join('\n'),
      };
      return await ai.models.generateContent({
        ...params,
        model,
      });
    } catch (err: any) {
      lastError = err;
      const status = Number(err?.status ?? err?.code);
      const message = String(err?.message ?? '');
      console.warn(`[Gemini Model Warning] Model ${model} failed (status=${status || 'unknown'}): ${message.slice(0, 140)}`);

      // Auth errors will not succeed with another model on the same key.
      if ([401, 403].includes(status) || /UNAUTHENTICATED|API_KEY_INVALID|API key not valid/i.test(message)) {
        throw err;
      }
      // Try next model on 400 (model retired/unsupported), 404, 429 (per-model quota), 500, 503, 504.
      const retriable =
        [400, 404, 429, 500, 503, 504].includes(status) ||
        /model.*(?:not found|not supported|unavailable|overloaded|deprecated)|RESOURCE_EXHAUSTED|overloaded|unavailable/i.test(message);
      if (!retriable) {
        throw err;
      }
    }
  }
  throw lastError;
}

export function safeParseJson(raw: string | null | undefined): any {
  if (!raw) return null;
  let cleaned = String(raw).trim();
  cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    try {
      const fixed = cleaned.replace(/\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, "\\\\");
      return JSON.parse(fixed);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch {
          try {
            const fixedMatch = match[0].replace(/\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, "\\\\");
            return JSON.parse(fixedMatch);
          } catch {
            return null;
          }
        }
      }
      return null;
    }
  }
}
