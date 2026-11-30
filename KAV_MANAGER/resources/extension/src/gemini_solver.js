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

  function buildVectorGraphContext(info) {
    const ge =
      (root && root.KAVGraphieEngine) ||
      (typeof require === 'function' ? (() => { try { return require('./graphie_engine.js'); } catch (_) { return null; } })() : null);
    if (!ge || typeof ge.summarizeVectorGraphForPrompt !== 'function') return '';

    const lines = [];
    const stemVgs = Array.isArray(info?.vectorGraphs) && info.vectorGraphs.length > 0
      ? info.vectorGraphs
      : (info?.graphieData?.isVectorGraph ? [info.graphieData] : []);
    stemVgs.forEach((vg, idx) => {
      const s = ge.summarizeVectorGraphForPrompt(vg, `Đồ thị đề bài #${idx + 1}`);
      if (s) lines.push(`- ${s}`);
    });
    if (Array.isArray(info?.choices)) {
      info.choices.forEach((ch, idx) => {
        if (ch?.vectorGraph?.isVectorGraph) {
          const s = ge.summarizeVectorGraphForPrompt(ch.vectorGraph, `Đồ thị Đáp án ${String.fromCharCode(65 + idx)} (index=${idx})`);
          if (s) lines.push(`- ${s}`);
        }
      });
    }
    if (info?.labelImage?.vectorGraph?.isVectorGraph) {
      const s = ge.summarizeVectorGraphForPrompt(info.labelImage.vectorGraph, 'Hình Label-Image');
      if (s) lines.push(`- ${s}`);
    }
    return lines.length > 0
      ? `\nDữ liệu tọa độ vector CHÍNH XÁC trích xuất từ SVG đồ thị Khan Academy (hãy ưu tiên kiểm chứng với dữ liệu này):\n${lines.join('\n')}`
      : '';
  }

  function buildMathPrompt(info, slug = '') {
    const wt = info?.widgetType || 'expression';
    const multi = Boolean(info?.multipleSelect);
    const hasPlusCOutside = info?.hasPlusCOutside !== false;
    const raw = String(info?.rawQuestionContent || info?.plainText || '').trim();
    const alts = Array.isArray(info?.graphAlts) && info.graphAlts.length > 0
      ? `\nMô tả hình vẽ/đồ thị (alt text):\n${info.graphAlts.map((a, i) => `- Hình ${i + 1}: ${a}`).join('\n')}`
      : '';
    const vecCtx = buildVectorGraphContext(info);

    const choicesText = Array.isArray(info?.choices) && info.choices.length > 0
      ? `\nCác phương án lựa chọn (đánh chỉ số từ 0):\n${info.choices
          .map((c, i) => `  [${i}] ${c.content || c.latex || c.text || c.imgAlt || `(Hình đáp án ${String.fromCharCode(65 + i)})`}`)
          .join('\n')}`
      : '';

    const dropdownText = Array.isArray(info?.allDropdownOptions) && info.allDropdownOptions.length > 1
      ? `\nCác Dropdown (theo thứ tự từ 0):\n${info.allDropdownOptions.map((opts, di) => `  Dropdown ${di}: ${opts.map((o, oi) => `[${oi}] ${o}`).join(' | ')}`).join('\n')}`
      : (Array.isArray(info?.dropdownOptions) && info.dropdownOptions.length > 0
        ? `\nCác lựa chọn Dropdown (đánh chỉ số từ 0):\n${info.dropdownOptions.map((o, i) => `  [${i}] ${o}`).join('\n')}`
        : '');

    const ordererText = Array.isArray(info?.ordererOptions) && info.ordererOptions.length > 0
      ? `\nCác thẻ Orderer có sẵn:\n${info.ordererOptions.map((o) => `  - ${o}`).join('\n')}`
      : '';

    const labelImageText = info?.labelImage && Array.isArray(info.labelImage.markers) && info.labelImage.markers.length > 0
      ? `\nCác chấm (marker) trên hình (tọa độ % từ góc trên-trái):\n${info.labelImage.markers
          .map((m) => `  - markerIndex=${m.index}: x=${m.x}%, y=${m.y}%${m.label ? ` (${m.label})` : ''}`)
          .join('\n')}\nCác đáp án nhãn cho từng chấm:\n${(info.labelImage.choices || []).map((c, i) => `  [${i}] ${c}`).join('\n')}`
      : '';

    let schemaNote = '';
    if (wt === 'orderer') {
      schemaNote =
        `Bài sắp xếp các thẻ theo thứ tự (orderer).\n` +
        `Trả JSON: {"action":"orderer","cardLetters":["A","D","E","A","C"],"cardTexts":["A. Thay trực tiếp",...],"steps":["Bước 1..."]}`;
    } else if (wt === 'categorizer') {
      const catItems = (info?.categorizer?.items || []).map((it, i) => `[${i}] ${it}`).join(' | ');
      const catCols = (info?.categorizer?.categories || []).map((c, i) => `[${i}] ${c}`).join(' | ');
      schemaNote =
        `Bài phân loại bảng (categorizer). Hàng: ${catItems}. Cột: ${catCols}.\n` +
        `Trả JSON: {"action":"categorizer","values":[0,1,0],"steps":["Bước 1..."]}`;
    } else if (wt === 'sorter') {
      schemaNote =
        `Bài sắp xếp các thẻ theo thứ tự (sorter). Thẻ: ${JSON.stringify(info?.sorter?.cards || [])}.\n` +
        `Trả JSON: {"action":"sorter","targetOrder":["...","..."],"steps":["Bước 1..."]}`;
    } else if (wt === 'matcher') {
      schemaNote =
        `Bài ghép cặp (matcher). Cột trái: ${JSON.stringify(info?.matcher?.left || [])}. Cột phải: ${JSON.stringify(info?.matcher?.right || [])}.\n` +
        `Trả JSON: {"action":"matcher","rightOrder":["...","..."],"steps":["Bước 1..."]}`;
    } else if (wt === 'grapher') {
      const avail = Array.isArray(info?.grapher?.availableTypes) ? info.grapher.availableTypes : [];
      const rng = JSON.stringify(info?.grapher?.range || [[-10, 10], [-10, 10]]);
      if (avail.includes('circle')) {
        schemaNote =
          `Bài vẽ đường tròn (interactive-graph circle) trên miền ${rng}.\n` +
          `Trả JSON: {"action":"grapher","plotType":"circle","center":[h,k],"radius":r,"coords":[[h,k],[h+r,k]],"asymptote":[],"steps":["Bước 1..."]}`;
      } else if (avail.includes('quadratic')) {
        schemaNote =
          `Bài vẽ parabol (grapher quadratic) trên miền ${rng}: coords[0] là đỉnh (h,k), coords[1] là 1 điểm nguyên khác thuộc parabol.\n` +
          `Trả JSON: {"action":"grapher","plotType":"quadratic","coords":[[h,k],[x2,y2]],"asymptote":[],"steps":["Bước 1..."]}`;
      } else if (avail.includes('linear')) {
        schemaNote =
          `Bài vẽ đường thẳng (grapher linear) trên miền ${rng}: 2 điểm phân biệt thuộc đường thẳng.\n` +
          `Trả JSON: {"action":"grapher","plotType":"linear","coords":[[x1,y1],[x2,y2]],"asymptote":[],"steps":["Bước 1..."]}`;
      } else if (info?.grapher?.widgetKind === 'interactive-graph' || avail.includes('point')) {
        schemaNote =
          `Bài chấm các điểm trên hệ trục (interactive-graph point) trên miền ${rng}. Đối xứng đồ thị y=b^x và y=log_b(x) biến mỗi điểm (x,y) thành (y,x).\n` +
          `Trả JSON: {"action":"grapher","plotType":"point","coords":[[x1,y1],[x2,y2],...],"asymptote":[],"steps":["Bước 1..."]}`;
      } else {
        schemaNote =
          `Bài vẽ đồ thị hàm mũ/lôgarit (grapher) trên hệ trục ${rng}.\n` +
          `Trả JSON: {"action":"grapher","plotType":"logarithm"|"exponential","coords":[[x1,y1],[x2,y2]],"asymptote":[[ax1,ay1],[ax2,ay2]],"steps":["Bước 1..."]}`;
      }
    } else if (wt === 'label_image') {
      schemaNote =
        `Bài gắn nhãn từng chấm trên hình ảnh (label-image).\n` +
        `Trả JSON: {"action":"label_image","selections":[{"markerIndex":0,"choiceIndex":1,"choiceText":"$90^\\circ$"},...],"steps":["Bước 1..."]}`;
    } else if (wt === 'multi_widget') {
      const hasDualRadio = Array.isArray(info?.radioGroups) && info.radioGroups.length >= 2;
      schemaNote = hasDualRadio
        ? `Bài có ${info.radioGroups.length} nhóm trắc nghiệm độc lập.\nTrả JSON: {"action":"multi_widget","radioGroups":[0,1],"steps":["Bước 1..."]}`
        : `Bài có nhiều ô nhập (${info.inputCount || 2} ô số/biểu thức, có thể kèm dropdown, sorter hoặc trắc nghiệm ${multi ? 'chọn NHIỀU' : 'chọn 1'}).\n` +
          `Dùng dấu chấm thập phân "." (VD: "-0.94", "0.36788"). Điền đủ theo đúng thứ tự từ trên xuống dưới, trái sang phải.\n` +
          `Trả JSON: {"action":"multi_widget","inputs":["...","..."],"dropdowns":[{"dropdownIndex":0,"optionText":"..."}],"choiceIndex":-1,"choiceIndices":[],"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'radio' && multi) {
      schemaNote =
        `Bài trắc nghiệm CHỌN TẤT CẢ các đáp án đúng (kiểm tra độc lập từng phương án 0..${Math.max(0, (info?.choices?.length || 1) - 1)}).\n` +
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
      `Bạn là chuyên gia giải Toán THPT Việt Nam (Toán lớp 10, Toán lớp 11 & Toán lớp 12 trên Khan Academy: Tập hợp & BPT bậc nhất hai ẩn, Hệ thức lượng tam giác, Vectơ, Thống kê, Hàm số & Parabol, Tọa độ Oxy & Đường tròn, Tổ hợp & Nhị thức Newton, Lượng giác, Dãy số & Cấp số, Hình không gian & Oxyz, Giới hạn & Liên tục, Mũ & Lôgarit, Xác suất, Đạo hàm, Nguyên hàm, Tích phân).\n` +
      `Hãy giải CHÍNH XÁC 100% bài toán sau ngay lần đầu tiên, kiểm chứng lại cẩn thận bằng phép thế số và đối chiếu đồ thị/hình vẽ (nếu có). CHỈ trả về JSON hợp lệ theo đúng cấu trúc yêu cầu, không viết thêm văn bản ngoài JSON.\n\n` +
      `Kiểm tra lần 2 bằng cách độc lập trước khi trả đáp án (đặc biệt các chuyên đề Toán 10 & Toán 11):\n` +
      `- Toán 10 (Tập hợp, Hệ BPT 2 ẩn, Vectơ, Thống kê, Parabol, Oxy Đường tròn, Tổ hợp, Nhị thức Newton): đường bờ nét đứt ⇔ dấu < hoặc >, nét liền ⇔ ≤ hoặc ≥; vectơ AB = (xB-xA; yB-yA); phương trình đường tròn (x-h)^2+(y-k)^2=R^2 có tâm (h;k) bán kính R; phương trình chứa căn phải thử lại điều kiện radicand ≥ 0 và loại nghiệm ngoại lai!\n` +
      `- Xác suất (Ch.8): xác định rõ không gian mẫu; với biểu đồ Venn/bảng 2 chiều đọc kỹ phần giao A∩B: xung khắc ⇔ P(A∩B)=0, P(A∪B)=P(A)+P(B)-P(A∩B). Không suy ra độc lập từ xung khắc; không tự ý nhân xác suất khi đề không cho độc lập. Với hai biến cố độc lập phân biệt rõ "và/còn/nhưng", "đúng một", "ít nhất một", "cả hai đều không" bằng biến cố đối. Chú ý loại trừ số thứ tự lớp/năm (VD: "lớp 10") khỏi số lượng phần tử.\n` +
      `- Lượng giác (Ch.1): trên đường tròn đơn vị x=cos(θ), y=sin(θ); phương trình sin/cos luôn có 2 họ nghiệm (α+2πn và π-α hoặc -α +2πn), kiểm tra cả n âm và miền [a,b].\n` +
      `- Dãy số & Cấp số (Ch.2): S_n cấp số nhân = u_1(1-q^n)/(1-q); chú ý dấu cách phần nghìn (42 000 = 42000).\n` +
      `- Giới hạn & Liên tục (Ch.5): phân biệt giới hạn trái/phải, chấm tròn đặc/rỗng, đường tiệm cận đứng (khử nhân tử chung trước!) và tiệm cận ngang (đọc cả x→+∞ và x→-∞ trên ảnh đồ thị). Orderer: chỉ dùng đúng thẻ có sẵn, lặp lại A sau bước biến đổi (E/F/G), nếu 0/0 không khử đại số được (VD: xe^x-e) chọn thẻ Ước lượng/Phương pháp khác.\n` +
      `- Mũ & Lôgarit (Ch.6): y=b^x và y=log_b(x) đối xứng qua y=x nên (x,y)↔(y,x); điền đủ tất cả ô trống ở cả hàng x lẫn hàng y. Đồ thị grapher: hai điểm phải thuộc đúng hàm (có hệ số a, phản xạ -x, tịnh tiến h,k) và không nằm trên đường tiệm cận.\n` +
      `- Hình không gian (Ch.7): đường chéo hình lập phương cạnh a là d=a√3; hình chóp đều (b/2)^2+h^2=l^2; lăng trụ tam giác cân dùng nửa cạnh đáy b/2.\n` +
      `- Thống kê (Ch.3) & Đạo hàm (Ch.9): dùng giá trị đại diện trung điểm khoảng; kiểm chứng đạo hàm hàm hợp/tích/thương bằng sai phân số.\n` +
      `Điền từng ô theo đúng thứ tự nhãn trong đề. Thiếu ảnh/số liệu cần thiết thì trả {"action":"unsupported","steps":["Nêu dữ liệu còn thiếu"]}, không đoán.\n` +
      `Bài tập (slug): ${slug || 'toan-thpt'}\n` +
      `Loại ô nhập (widgetType): ${wt}\n` +
      `Đề bài:\n${raw}${alts}${vecCtx}${choicesText}${dropdownText}${ordererText}${labelImageText}\n\n` +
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
    if (parsed.action === 'unsupported') return null;
    const wt = info?.widgetType || 'expression';
    const multi = Boolean(info?.multipleSelect);
    const choices = Array.isArray(info?.choices) ? info.choices : [];
    const steps = Array.isArray(parsed.steps) && parsed.steps.length > 0
      ? [`🤖 Gemini (${modelId}):`, ...parsed.steps.map(String)]
      : [`🤖 Giải bởi Gemini (${modelId})`];

    if (parsed.action === 'orderer' || wt === 'orderer') {
      const cardLetters = Array.isArray(parsed.cardLetters) ? parsed.cardLetters.map(String) : [];
      const cardTexts = Array.isArray(parsed.cardTexts) ? parsed.cardTexts.map(String) : [];
      if (cardLetters.length === 0 && cardTexts.length === 0) return null;
      if (cardLetters.length && cardTexts.length && cardLetters.length !== cardTexts.length) return null;
      if (Array.isArray(info?.ordererOptions) && info.ordererOptions.length) {
        const clean = (s) => String(s).replace(/[*_$`]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (!(cardTexts.length ? cardTexts : cardLetters).every((want) => info.ordererOptions.some((s) =>
          /^[a-z]$/i.test(want) ? clean(s).match(/^([a-z])(?:[.):\s-]|$)/)?.[1] === clean(want) : clean(s) === clean(want)))) return null;
      }
      return { ok: true, fromGemini: true, geminiModel: modelId, action: 'orderer', cardLetters, cardTexts, steps };
    }

    if (parsed.action === 'categorizer' || wt === 'categorizer') {
      const values = Array.isArray(parsed.values) ? parsed.values.map(Number) : [];
      if (values.length === 0 || !values.every(Number.isInteger)) return null;
      return { ok: true, fromGemini: true, geminiModel: modelId, action: 'categorizer', values, steps };
    }

    if (parsed.action === 'sorter' || wt === 'sorter') {
      const targetOrder = Array.isArray(parsed.targetOrder) ? parsed.targetOrder.map(String) : [];
      if (targetOrder.length === 0) return null;
      return { ok: true, fromGemini: true, geminiModel: modelId, action: 'sorter', targetOrder, steps };
    }

    if (parsed.action === 'matcher' || wt === 'matcher') {
      const rightOrder = Array.isArray(parsed.rightOrder) ? parsed.rightOrder.map(String) : [];
      if (rightOrder.length === 0) return null;
      return { ok: true, fromGemini: true, geminiModel: modelId, action: 'matcher', rightOrder, steps };
    }

    if (parsed.action === 'grapher' || wt === 'grapher') {
      const plotType = String(parsed.plotType || 'logarithm');
      if (plotType === 'circle' && Array.isArray(parsed.center) && parsed.center.length === 2 && Number.isFinite(Number(parsed.radius)) && Number(parsed.radius) > 0) {
        const [h, k] = parsed.center.map(Number);
        const r = Number(parsed.radius);
        return {
          ok: true,
          fromGemini: true,
          geminiModel: modelId,
          action: 'grapher',
          plotType: 'circle',
          center: [h, k],
          radius: r,
          coords: [[h, k], [h + r, k]],
          asymptote: [],
          steps
        };
      }
      const coords = Array.isArray(parsed.coords) ? parsed.coords : [];
      const asymptote = Array.isArray(parsed.asymptote) ? parsed.asymptote : [];
      const point = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
      const minPts = plotType === 'point' ? 1 : 2;
      if (coords.length < minPts || !coords.every(point) || !asymptote.every(point)) return null;
      if (['logarithm', 'exponential'].includes(plotType) && (coords.length !== 2 || asymptote.length !== 2)) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'grapher',
        plotType,
        coords,
        asymptote,
        steps
      };
    }

    if (parsed.action === 'label_image' || wt === 'label_image') {
      const selections = Array.isArray(parsed.selections) ? parsed.selections : [];
      if (selections.length === 0) return null;
      return { ok: true, fromGemini: true, geminiModel: modelId, action: 'label_image', selections, steps };
    }

    if (parsed.action === 'multi_widget' || wt === 'multi_widget') {
      const inputs = Array.isArray(parsed.inputs) ? parsed.inputs.map((v) => String(v).replace(',', '.').trim()) : [];
      const dropdowns = Array.isArray(parsed.dropdowns) ? parsed.dropdowns : null;
      const radioGroups = Array.isArray(parsed.radioGroups) ? parsed.radioGroups.map(Number) : null;
      if (inputs.length === 0 && (!dropdowns || dropdowns.length === 0) && (!radioGroups || radioGroups.length === 0)) return null;
      const choiceIndices = Array.isArray(parsed.choiceIndices)
        ? parsed.choiceIndices.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < choices.length)
        : (typeof parsed.choiceIndex === 'number' && parsed.choiceIndex >= 0 && parsed.choiceIndex < choices.length ? [parsed.choiceIndex] : []);
      const expressions = inputs.map((val) => ({
        latex: val,
        keystrokes: root.KAVSolver?.latexToKeystrokes ? root.KAVSolver.latexToKeystrokes(val) : val.split('')
      }));
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'multi_widget',
        inputs,
        expressions,
        dropdowns,
        radioGroups,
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
