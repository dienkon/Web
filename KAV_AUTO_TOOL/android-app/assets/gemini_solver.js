/**
 * KAV Auto Study v7.0 - Gemini API Multimodal Math Solver (src/gemini_solver.js)
 * Supports user-supplied Gemini API keys, model selection (default: gemini-3.5-flash-lite),
 * thinkingLevel configuration, CORS/CSP-safe background proxy, and multimodal Graphie image input.
 */
(function (root) {
  'use strict';

  const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

  const ALLOWED_MODELS = [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Mặc định • Nhanh & Rẻ)', supportsThinkingLevel: true },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Ổn định • Toán chuẩn)', supportsThinkingLevel: true },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Mới nhất • Thông minh)', supportsThinkingLevel: true },
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Siêu nhẹ)', supportsThinkingLevel: true },
    { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (Toán khó)', supportsThinkingLevel: true },
    { id: 'gemini-3-pro-preview', label: 'Gemini 3 Pro Preview', supportsThinkingLevel: true },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Tự định tuyến 3.5 Flash-Lite)', supportsThinkingLevel: false },
    { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite', supportsThinkingLevel: false },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', supportsThinkingLevel: false }
  ];

  const THINKING_LEVELS = ['minimal', 'low', 'medium', 'high'];

  function normalizeModelId(modelId) {
    const clean = String(modelId || 'gemini-3.5-flash-lite').trim().replace(/^models\//i, '');
    return clean || 'gemini-3.5-flash-lite';
  }

  function supportsThinkingLevel(modelId) {
    const id = normalizeModelId(modelId).toLowerCase();
    return /^gemini-3/.test(id);
  }

  /**
   * Sends HTTP request via Chrome Extension background Service Worker (avoids page CSP on vi.khanacademy.org),
   * falling back to GM_xmlhttpRequest (Userscript) or direct fetch (Android WebView / Node tests).
   */
  async function transportRequest({ method = 'POST', url, body = null, timeoutMs = 25000 }) {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
      return new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: 'Hết thời gian chờ kết nối Gemini API' }), timeoutMs);
        try {
          chrome.runtime.sendMessage(
            { type: 'KAV_GEMINI_HTTP', method, url, body },
            (resp) => {
              clearTimeout(timer);
              if (chrome.runtime.lastError) {
                resolve({ ok: false, error: chrome.runtime.lastError.message || 'Background proxy error' });
                return;
              }
              resolve(resp || { ok: false, error: 'Không nhận được phản hồi từ background' });
            }
          );
        } catch (err) {
          clearTimeout(timer);
          resolve({ ok: false, error: err?.message || String(err) });
        }
      });
    }

    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((resolve) => {
        GM_xmlhttpRequest({
          method,
          url,
          headers: body ? { 'Content-Type': 'application/json' } : {},
          data: body ? JSON.stringify(body) : undefined,
          timeout: timeoutMs,
          onload: (r) => {
            try {
              const data = JSON.parse(r.responseText || '{}');
              resolve({ ok: r.status >= 200 && r.status < 300, status: r.status, data, error: data?.error?.message });
            } catch (e) {
              resolve({ ok: false, status: r.status, error: 'Invalid JSON response' });
            }
          },
          onerror: () => resolve({ ok: false, error: 'Lỗi mạng GM_xmlhttpRequest' }),
          ontimeout: () => resolve({ ok: false, error: 'Hết thời gian chờ Gemini API' })
        });
      });
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl?.signal
      });
      const data = await resp.json().catch(() => ({}));
      return {
        ok: resp.ok,
        status: resp.status,
        data,
        error: resp.ok ? null : data?.error?.message || `HTTP ${resp.status}`
      };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function buildMathPrompt(info, slug = '') {
    const wt = info?.widgetType || 'expression';
    const multi = Boolean(info?.multipleSelect);
    const hasPlusCOutside = info?.hasPlusCOutside !== false;
    const raw = String(info?.rawQuestionContent || info?.plainText || '').trim();
    const alts = Array.isArray(info?.graphAlts) && info.graphAlts.length > 0
      ? `\nMô tả hình vẽ/đồ thị (alt text):\n${info.graphAlts.map((a, i) => `- Hình ${i + 1}: ${a}`).join('\n')}`
      : '';

    const choicesText = Array.isArray(info?.choices) && info.choices.length > 0
      ? `\nCác phương án lựa chọn (đánh chỉ số từ 0):\n${info.choices
          .map((c, i) => `  [${i}] ${c.content || c.latex || c.text}`)
          .join('\n')}`
      : '';

    const dropdownText = Array.isArray(info?.dropdownOptions) && info.dropdownOptions.length > 0
      ? `\nCác lựa chọn Dropdown (đánh chỉ số từ 0):\n${info.dropdownOptions.map((o, i) => `  [${i}] ${o}`).join('\n')}`
      : '';

    let schemaNote = '';
    if (wt === 'multi_widget') {
      schemaNote =
        `Bài có ${info.inputCount || 3} ô nhập số/phân số + 1 phần chọn đáp án (${multi ? 'chọn NHIỀU đáp án đúng' : 'chọn 1 đáp án đúng'}).\n` +
        `Trả JSON: {"action":"multi_widget","inputs":["1/6","5/36",...],"choiceIndex":0,"choiceIndices":[0,2],"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'radio' && multi) {
      schemaNote =
        `Bài trắc nghiệm CHỌN TẤT CẢ các đáp án đúng.\n` +
        `Trả JSON: {"action":"multi_radio","choiceIndices":[0,2],"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'radio') {
      schemaNote =
        `Bài trắc nghiệm chọn 1 đáp án duy nhất.\n` +
        `Trả JSON: {"action":"radio","choiceIndex":0,"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'dropdown') {
      schemaNote =
        `Bài chọn Dropdown.\n` +
        `Trả JSON: {"action":"dropdown","optionIndex":0,"optionText":"...","steps":["Bước 1..."]}`;
    } else if (wt === 'numeric') {
      schemaNote =
        `Bài điền số/phân số (numeric-input). Nếu yêu cầu phân số tối giản dùng dạng "a/b" (VD: "9/56"); nếu yêu cầu làm tròn dùng dấu chấm thập phân "." (VD: "2.278", "0.67").\n` +
        `Trả JSON: {"action":"input","plainNumeric":"...","latex":"...","steps":["Bước 1...","Bước 2..."]}`;
    } else {
      schemaNote =
        `Bài điền biểu thức toán LaTeX (expression). ${
          hasPlusCOutside
            ? 'QUAN TRỌNG: "+ C" ĐÃ CÓ SẴN BÊN NGOÀI Ô NHẬP — TUYỆT ĐỐI KHÔNG VIẾT "+ C" TRONG ĐÁP ÁN!'
            : 'Nếu là nguyên hàm không có +C bên ngoài thì ghi đủ +C.'
        }\nDùng LaTeX chuẩn như \\frac{3}{4}x^{\\frac{4}{3}}, 16\\sin(x), 32\\pi, 24\\sqrt{3}.\n` +
        `Trả JSON: {"action":"input","latex":"...","plainNumeric":"...","steps":["Bước 1...","Bước 2..."]}`;
    }

    return (
      `Bạn là chuyên gia giải Toán lớp 12 Việt Nam (Khan Academy — Giải tích, Nguyên hàm, Tích phân, Ứng dụng đạo hàm, Xác suất có điều kiện).\n` +
      `Hãy giải CHÍNH XÁC 100% bài toán sau ngay lần đầu tiên. CHỈ trả về JSON hợp lệ theo đúng cấu trúc yêu cầu, không giải thích thừa ngoài JSON.\n\n` +
      `Bài tập (slug): ${slug || 'toan-12'}\n` +
      `Loại ô nhập (widgetType): ${wt}\n` +
      `Đề bài:\n${raw}${alts}${choicesText}${dropdownText}\n\n` +
      `Yêu cầu định dạng đầu ra JSON:\n${schemaNote}`
    );
  }

  function extractJsonFromGeminiResponse(apiData) {
    const candidates = apiData?.candidates;
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    const parts = candidates[0]?.content?.parts || [];
    const text = parts
      .filter((p) => typeof p.text === 'string' && !p.thought)
      .map((p) => p.text)
      .join('\n')
      .trim();
    if (!text) return null;

    // Strip optional ```json ... ``` fences
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonCandidate = fenced ? fenced[1].trim() : text;
    try {
      return JSON.parse(jsonCandidate);
    } catch (_) {
      const start = jsonCandidate.indexOf('{');
      const end = jsonCandidate.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(jsonCandidate.slice(start, end + 1));
        } catch (_) {}
      }
    }
    return null;
  }

  function convertParsedToPlan(parsed, info, modelId) {
    if (!parsed || typeof parsed !== 'object') return null;
    const wt = info?.widgetType || 'expression';
    const multi = Boolean(info?.multipleSelect);
    const choices = Array.isArray(info?.choices) ? info.choices : [];
    const steps = Array.isArray(parsed.steps) && parsed.steps.length > 0
      ? [`🤖 Gemini (${modelId}):`, ...parsed.steps.map(String)]
      : [`🤖 Giải bởi Gemini (${modelId})`];

    if (parsed.action === 'multi_widget' || wt === 'multi_widget') {
      const inputs = Array.isArray(parsed.inputs) ? parsed.inputs.map((v) => String(v).replace(',', '.').trim()) : [];
      if (inputs.length === 0) return null;
      const choiceIndices = Array.isArray(parsed.choiceIndices)
        ? parsed.choiceIndices.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < choices.length)
        : (typeof parsed.choiceIndex === 'number' && parsed.choiceIndex >= 0 && parsed.choiceIndex < choices.length ? [parsed.choiceIndex] : []);
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'multi_widget',
        inputs,
        choiceIndex: choiceIndices[0] ?? -1,
        choiceIndices,
        steps
      };
    }

    if ((parsed.action === 'multi_radio' || (wt === 'radio' && multi)) && choices.length > 0) {
      let idxs = Array.isArray(parsed.choiceIndices) ? parsed.choiceIndices.map(Number) : [];
      if (idxs.length === 0 && typeof parsed.choiceIndex === 'number') idxs = [parsed.choiceIndex];
      idxs = Array.from(new Set(idxs.filter((i) => Number.isInteger(i) && i >= 0 && i < choices.length)));
      if (idxs.length === 0) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'multi_radio',
        choiceIndices: idxs,
        choiceIndex: idxs[0],
        steps
      };
    }

    if ((parsed.action === 'radio' || wt === 'radio') && choices.length > 0) {
      const idx = Number(parsed.choiceIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= choices.length) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'radio',
        choiceIndex: idx,
        steps
      };
    }

    if (parsed.action === 'dropdown' || wt === 'dropdown') {
      const opts = Array.isArray(info?.dropdownOptions) ? info.dropdownOptions : [];
      let optIdx = Number(parsed.optionIndex);
      let optText = String(parsed.optionText || '').trim();
      if ((!Number.isInteger(optIdx) || optIdx < 0 || optIdx >= opts.length) && optText && opts.length > 0) {
        optIdx = opts.findIndex((o) => o.toLowerCase().includes(optText.toLowerCase()));
      }
      if (!optText && Number.isInteger(optIdx) && opts[optIdx]) optText = opts[optIdx];
      if (!optText && optIdx < 0) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'dropdown',
        optionIndex: optIdx >= 0 ? optIdx : 0,
        optionText: optText,
        steps
      };
    }

    // Expression or Numeric input
    let latex = String(parsed.latex || parsed.plainNumeric || '').trim();
    let plain = String(parsed.plainNumeric || parsed.latex || '').trim();
    if (!latex) return null;

    // Strip accidental $ delimiters or trailing + C when + C is outside
    latex = latex.replace(/^\$+|\$+$/g, '').trim();
    plain = plain.replace(/^\$+|\$+$/g, '').replace(/,/g, '.').trim();
    if (info?.hasPlusCOutside !== false) {
      latex = latex.replace(/\+\s*C\s*$/i, '').trim();
      plain = plain.replace(/\+\s*C\s*$/i, '').trim();
    }
    if (wt === 'numeric') {
      plain = plain.replace(/\\d?frac\{(-?\d+)\}\{(\d+)\}/g, '$1/$2');
      latex = plain;
    }

    const ks = root.KAVSolver?.latexToKeystrokes ? root.KAVSolver.latexToKeystrokes(latex) : latex.split('');
    return {
      ok: true,
      fromGemini: true,
      geminiModel: modelId,
      action: 'input',
      latex,
      plainNumeric: plain,
      keystrokes: ks,
      steps
    };
  }

  /**
   * Solve a Khan Academy question using the user's Gemini API key & chosen model.
   * Accepts either (info, opts) OR a single unified object ({ info, apiKey, model, thinkingLevel, slug, imageData, imageBase64, imageMimeType }).
   */
  async function solveWithGemini(infoOrParams, optsArg) {
    let info = infoOrParams;
    let opts = optsArg || {};
    if (!optsArg && infoOrParams && typeof infoOrParams === 'object' && ('apiKey' in infoOrParams || 'info' in infoOrParams)) {
      info = infoOrParams.info || {};
      opts = infoOrParams;
    }
    const {
      apiKey,
      model = 'gemini-3.5-flash-lite',
      thinkingLevel = 'low',
      slug = '',
      imageData = null,
      imageBase64 = null,
      imageMimeType = 'image/png'
    } = opts;

    const key = String(apiKey || '').trim();
    if (!key) return { ok: false, error: 'Chưa cấu hình Gemini API Key' };

    const modelId = normalizeModelId(model);
    const prompt = buildMathPrompt(info, slug);
    const parts = [{ text: prompt }];
    const imgB64 = imageData?.base64 || imageBase64;
    const imgMime = imageData?.mimeType || imageMimeType || 'image/png';
    if (imgB64) {
      parts.push({
        inlineData: {
          mimeType: imgMime,
          data: imgB64
        }
      });
    }

    const buildBody = (withThinking) => {
      const genConfig = {
        responseMimeType: 'application/json',
        temperature: 0.1
      };
      if (withThinking && supportsThinkingLevel(modelId) && THINKING_LEVELS.includes(thinkingLevel)) {
        genConfig.thinkingConfig = { thinkingLevel };
      }
      return {
        contents: [{ role: 'user', parts }],
        generationConfig: genConfig
      };
    };

    const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
    let res = await transportRequest({ method: 'POST', url, body: buildBody(true) });

    // Auto-retry cleanly without thinkingConfig if a model variant rejects it
    if (!res.ok && res.status === 400 && supportsThinkingLevel(modelId)) {
      res = await transportRequest({ method: 'POST', url, body: buildBody(false) });
    }

    if (!res.ok) {
      return { ok: false, error: res.error || `Gemini API lỗi (HTTP ${res.status || '?'})` };
    }

    const parsed = extractJsonFromGeminiResponse(res.data);
    const plan = convertParsedToPlan(parsed, info, modelId);
    if (!plan) {
      return { ok: false, error: 'Gemini trả về định dạng không khớp widget' };
    }
    return plan;
  }

  /**
   * Tests the user's Gemini API key and returns available generateContent models.
   */
  async function testConnectionAndListModels(apiKey, preferredModel = 'gemini-3.5-flash-lite') {
    const key = String(apiKey || '').trim();
    if (!key) return { ok: false, error: 'Vui lòng nhập Gemini API Key trước!' };

    const listUrl = `${GEMINI_API_BASE}/models?key=${encodeURIComponent(key)}&pageSize=100`;
    const listRes = await transportRequest({ method: 'GET', url: listUrl, timeoutMs: 12000 });
    if (!listRes.ok) {
      return { ok: false, error: listRes.error || `API Key không hợp lệ (HTTP ${listRes.status || '?'})` };
    }

    const remoteModels = (listRes.data?.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => ({
        id: String(m.name || '').replace(/^models\//, ''),
        label: m.displayName || String(m.name || '').replace(/^models\//, '')
      }))
      .filter((m) => /gemini/i.test(m.id));

    // Quick tiny ping on preferredModel to confirm quota & access
    const modelId = normalizeModelId(preferredModel);
    const pingUrl = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
    const pingRes = await transportRequest({
      method: 'POST',
      url: pingUrl,
      timeoutMs: 15000,
      body: {
        contents: [{ role: 'user', parts: [{ text: '2+2=? Reply only 4.' }] }],
        generationConfig: { maxOutputTokens: 16 }
      }
    });

    return {
      ok: pingRes.ok,
      modelTested: modelId,
      models: remoteModels,
      error: pingRes.ok ? null : (pingRes.error || `Model ${modelId} không phản hồi (HTTP ${pingRes.status})`)
    };
  }

  const KAVGeminiSolver = {
    ALLOWED_MODELS,
    THINKING_LEVELS,
    normalizeModelId,
    buildMathPrompt,
    extractJsonFromGeminiResponse,
    convertParsedToPlan,
    solveWithGemini,
    testConnectionAndListModels
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVGeminiSolver;
  }
  root.KAVGeminiSolver = KAVGeminiSolver;
})(typeof globalThis !== 'undefined' ? globalThis : window);
