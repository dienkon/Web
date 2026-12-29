// ============================================================================
//  HSG·OJ — Multi-Layer Anti-AI Cheating Detection Engine (C++17)
//  - NEVER blocks student submissions; silently computes an AI probability
//    percentage (0–100%) + explainable signal breakdown for Admins ONLY.
//  - Layer 1: Silent Editor Behavioral Telemetry (paste bursts, tab-blur
//             before paste, typing cadence, edit/backspace ratio, test runs,
//             excluding built-in HSG starter/snippet insertions).
//  - Layer 2: Deep C++17 Static Stylometry & Structural Heuristics tuned
//             specifically for Vietnamese HSG Tin học THPT vs LLM outputs
//             (ChatGPT, Claude, Gemini, DeepSeek, Copilot).
//  - Layer 3: Structural Token-Shingle Fingerprinting (clone detection across
//             students submitting identical AI outputs).
// ============================================================================

const CPP_KEYWORDS = new Set([
  'alignas', 'alignof', 'and', 'and_eq', 'asm', 'auto', 'bitand', 'bitor', 'bool',
  'break', 'case', 'catch', 'char', 'char16_t', 'char32_t', 'class', 'compl',
  'const', 'constexpr', 'const_cast', 'continue', 'decltype', 'default', 'delete',
  'do', 'double', 'dynamic_cast', 'else', 'enum', 'explicit', 'export', 'extern',
  'false', 'float', 'for', 'friend', 'goto', 'if', 'inline', 'int', 'long',
  'mutable', 'namespace', 'new', 'noexcept', 'not', 'not_eq', 'nullptr', 'operator',
  'or', 'or_eq', 'private', 'protected', 'public', 'register', 'reinterpret_cast',
  'return', 'short', 'signed', 'sizeof', 'static', 'static_assert', 'static_cast',
  'struct', 'switch', 'template', 'this', 'thread_local', 'throw', 'true', 'try',
  'typedef', 'typeid', 'typename', 'union', 'unsigned', 'using', 'virtual', 'void',
  'volatile', 'wchar_t', 'while', 'xor', 'xor_eq',
  // Standard library common tokens (excluded from custom identifier stats)
  'std', 'cin', 'cout', 'cerr', 'endl', 'ios', 'ios_base', 'sync_with_stdio',
  'tie', 'main', 'vector', 'string', 'pair', 'map', 'unordered_map', 'set',
  'unordered_set', 'multiset', 'queue', 'deque', 'stack', 'priority_queue',
  'bitset', 'array', 'tuple', 'sort', 'stable_sort', 'reverse', 'lower_bound',
  'upper_bound', 'binary_search', 'min', 'max', 'swap', 'abs', 'fabs', 'sqrt',
  'pow', 'log', 'log2', 'gcd', 'lcm', 'fill', 'memset', 'memcpy', 'push_back',
  'emplace_back', 'pop_back', 'push', 'pop', 'front', 'back', 'top', 'begin',
  'end', 'rbegin', 'rend', 'size', 'empty', 'clear', 'resize', 'reserve',
  'assign', 'insert', 'erase', 'find', 'count', 'first', 'second', 'make_pair',
  'getline', 'substr', 'length', 'freopen', 'stdin', 'stdout', 'printf', 'scanf',
  'fixed', 'setprecision', 'numeric_limits', 'INT_MAX', 'INT_MIN', 'LLONG_MAX',
  'LLONG_MIN', 'NULL', 'EOF', 'size_t', 'int64_t', 'uint64_t', 'int32_t',
  'include', 'define', 'ifdef', 'ifndef', 'endif', 'pragma', 'bits', 'stdc',
]);

// Textbook English AI tutorial comment patterns (very rare in real VN HSG student code)
const AI_EN_COMMENT_PATTERNS = [
  /\/\/\s*(?:fast\s+i\/?o|optimize\s+i\/?o|speed\s+up\s+i\/?o)/i,
  /\/\/\s*(?:read\s+(?:the\s+)?input|input\s+reading|parse\s+input)/i,
  /\/\/\s*(?:output|print)\s+(?:the\s+)?(?:result|answer|final)/i,
  /\/\/\s*(?:edge\s+case|base\s+case|corner\s+case|special\s+case|boundary\s+check)/i,
  /\/\/\s*(?:time|space)\s+complexity\s*[:\-]?\s*o\(/i,
  /\/\/\s*(?:initialize|initialise)\s+(?:the\s+|dp|array|variables|table)/i,
  /\/\/\s*(?:handle|check|verify|validate|ensure)\s+(?:if|the|that|whether)/i,
  /\/\/\s*(?:iterate|loop)\s+(?:through|over)\s+(?:the|all|each)/i,
  /\/\/\s*(?:helper\s+function|utility\s+function|function\s+to\s+(?:check|compute|find|calculate))/i,
  /\/\/\s*(?:dynamic\s+programming|binary\s+search|sliding\s+window|two\s+pointers|prefix\s+sum|greedy\s+approach)/i,
  /\/\/\s*(?:step\s*\d+\s*[:\-.]|phase\s*\d+|part\s*\d+)/i,
  /\/\/\s*(?:sort\s+the\s+|store\s+the\s+|compute\s+the\s+|calculate\s+the\s+|update\s+the\s+|find\s+the\s+)/i,
  /\/\/\s*(?:note|important|explanation|approach|algorithm|intuition)\s*:/i,
];

// Vietnamese AI tutorial comment patterns (ChatGPT / Gemini / Claude prompted in Vietnamese)
const AI_VI_COMMENT_PATTERNS = [
  /\/\/\s*(?:tối\s+ưu\s+(?:tốc\s+độ\s+)?nhập\s*xuất|tăng\s+tốc\s+nhập\s*xuất|nhập\s*xuất\s+nhanh)/i,
  /\/\/\s*(?:đọc\s+dữ\s+liệu\s+đầu\s+vào|nhập\s+dữ\s+liệu\s+đầu\s+vào)/i,
  /\/\/\s*(?:khởi\s+tạo\s+(?:mảng|biến|giá\s+trị|bảng\s+quy\s+hoạch|trạng\s+thái))/i,
  /\/\/\s*(?:trường\s+hợp\s+(?:cơ\s+sở|đặc\s+biệt|biên|ngoại\s+lệ))/i,
  /\/\/\s*(?:độ\s+phức\s+tạp(?:\s+thời\s+gian|\s+không\s+gian)?\s*[:\-]?\s*o\()/i,
  /\/\/\s*(?:in\s+(?:ra\s+)?kết\s+quả(?:\s+cuối\s+cùng)?|xuất\s+kết\s+quả)/i,
  /\/\/\s*(?:bước\s*\d+\s*[:\-.])/i,
  /\/\/\s*(?:hàm\s+(?:kiểm\s+tra|tính\s+toán|hỗ\s+trợ|xử\s+lý)|duyệt\s+qua\s+(?:từng|các|tất\s+cả)\s+phần\s+tử)/i,
  /\/\/\s*(?:cập\s+nhật\s+(?:kết\s+quả|đáp\s+án|giá\s+trị)|kiểm\s+tra\s+điều\s+kiện)/i,
  /\/\/\s*(?:lưu\s+ý|giải\s+thích|ý\s+tưởng|thuật\s+toán)\s*:/i,
];

// Authentic Vietnamese HSG CP idioms (mitigate false positives!)
const HUMAN_HSG_IDIOM_PATTERNS = [
  /^\s*#define\s+(?:ll|pb|fi|se|mp|pii|pll|all|sz|FOR|FORD|REP|el|endl)\b/m,
  /^\s*typedef\s+long\s+long\s+ll\s*;/m,
  /^\s*(?:const\s+int|int)\s+(?:maxn|maxN|MAXN|NMAX|oo)\s*=\s*/m,
  /\bfreopen\s*\(\s*"[^"]+\.INP"\s*,\s*"r"\s*,\s*stdin\s*\)/i,
  /\b(?:kq|dem|tong|gtln|gtnn|luu|nhap|xuat|kt|ktra|snt|ucln|bcnn|dapan)\b/,
  /^\s*\/\/\s*(?:cout|cerr|printf|for|if|while)\b/m, // commented-out debug code
];

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function getAiRiskMeta(scoreRaw) {
  const score = Math.round(clamp(Number(scoreRaw) || 0, 0, 100));
  if (score >= 85) {
    return {
      score,
      level: 'critical',
      label: 'Rất cao (Nghi AI)',
      shortLabel: 'Rất cao',
      icon: '🔴',
      cls: 'ai-risk-critical',
      color: '#dc2626',
    };
  }
  if (score >= 70) {
    return {
      score,
      level: 'high',
      label: 'Nghi ngờ cao',
      shortLabel: 'Cao',
      icon: '🟠',
      cls: 'ai-risk-high',
      color: '#ea580c',
    };
  }
  if (score >= 50) {
    return {
      score,
      level: 'medium',
      label: 'Nghi ngờ TB',
      shortLabel: 'Trung bình',
      icon: '🟡',
      cls: 'ai-risk-medium',
      color: '#d97706',
    };
  }
  if (score >= 25) {
    return {
      score,
      level: 'low',
      label: 'Ít dấu hiệu',
      shortLabel: 'Thấp',
      icon: '🔵',
      cls: 'ai-risk-low',
      color: '#2563eb',
    };
  }
  return {
    score,
    level: 'clean',
    label: 'An toàn / Tự code',
    shortLabel: 'An toàn',
    icon: '🟢',
    cls: 'ai-risk-clean',
    color: '#16a34a',
  };
}

// ============================================================================
//  LAYER 1: SILENT EDITOR BEHAVIORAL TELEMETRY TRACKER
// ============================================================================
export function createEditorBehaviorTracker(probCode, initialCode = '') {
  const now = Date.now();
  const s = {
    probCode: String(probCode || ''),
    openedAt: now,
    firstEditAt: 0,
    lastEditAt: 0,
    lastBlurAt: 0,
    lastFocusAt: now,
    initialLen: String(initialCode || '').length,
    typedChars: 0,
    deletedChars: 0,
    keystrokeEvents: 0,
    backspaceEvents: 0,
    externalPasteChars: 0,
    externalPasteCount: 0,
    internalPasteChars: 0,
    largestExternalPaste: 0,
    snippetChars: 0,
    templateResetCount: 0,
    uploadedFile: false,
    uploadedFileChars: 0,
    tabBlurCount: 0,
    blurThenPasteCount: 0,
    runTestCount: 0,
    internalClipboard: '',
    pasteLog: [], // keep max 8 recent large external pastes
    activeIntervalsMs: 0,
    _lastActivityTick: 0,
  };

  const bumpActivity = (ts) => {
    if (!s.firstEditAt) s.firstEditAt = ts;
    if (s._lastActivityTick > 0) {
      const gap = ts - s._lastActivityTick;
      if (gap > 0 && gap <= 45000) s.activeIntervalsMs += gap;
    }
    s._lastActivityTick = ts;
    s.lastEditAt = ts;
  };

  return {
    markInternalCopy(text) {
      s.internalClipboard = String(text || '');
    },

    markSnippetInserted(text) {
      const len = String(text || '').length;
      s.snippetChars += len;
      bumpActivity(Date.now());
    },

    markTemplateReset() {
      s.templateResetCount++;
    },

    markFileUploaded(text) {
      s.uploadedFile = true;
      s.uploadedFileChars = String(text || '').length;
      bumpActivity(Date.now());
    },

    markRunTest() {
      s.runTestCount++;
    },

    markBlur() {
      s.lastBlurAt = Date.now();
      s.tabBlurCount++;
    },

    markFocus() {
      s.lastFocusAt = Date.now();
    },

    onCodeMirrorChange(changeObj) {
      if (!changeObj) return;
      const origin = String(changeObj.origin || '');
      if (origin === 'setValue' || origin === 'hsg-snippet' || origin === 'hsg-template' || origin === 'hsg-format') {
        return;
      }

      const ts = Date.now();
      const insertedText = Array.isArray(changeObj.text) ? changeObj.text.join('\n') : '';
      const removedText = Array.isArray(changeObj.removed) ? changeObj.removed.join('\n') : '';
      const insLen = insertedText.length;
      const remLen = removedText.length;

      bumpActivity(ts);

      if (origin === 'paste') {
        const cleanIns = insertedText.trim();
        const isInternal = cleanIns.length > 0 && s.internalClipboard.trim() === cleanIns;
        if (isInternal) {
          s.internalPasteChars += insLen;
        } else {
          s.externalPasteChars += insLen;
          if (insLen >= 30) s.externalPasteCount++;
          if (insLen > s.largestExternalPaste) s.largestExternalPaste = insLen;
          const blurDelta = s.lastBlurAt > 0 ? (ts - s.lastBlurAt) : Infinity;
          const focusDelta = s.lastFocusAt > 0 ? (ts - s.lastFocusAt) : Infinity;
          if (insLen >= 100 && (blurDelta <= 45000 || (s.tabBlurCount > 0 && focusDelta <= 18000))) {
            s.blurThenPasteCount++;
          }
          if (insLen >= 60) {
            s.pasteLog.push({ len: insLen, lines: (changeObj.text || []).length, ts });
            if (s.pasteLog.length > 8) s.pasteLog.shift();
          }
        }
        return;
      }

      if (origin === '+delete' || (remLen > 0 && insLen === 0)) {
        s.deletedChars += remLen;
        s.backspaceEvents++;
        return;
      }

      // Normal typing / enter / auto-close / autocomplete
      if (insLen > 0) {
        if (insLen <= 12) {
          s.typedChars += insLen;
          s.keystrokeEvents++;
        } else if (origin === '+input') {
          // Unusual giant single '+input' event (e.g. programmatic injection / IME paste)
          s.externalPasteChars += insLen;
          s.externalPasteCount++;
          if (insLen > s.largestExternalPaste) s.largestExternalPaste = insLen;
        } else {
          s.typedChars += Math.min(insLen, 16);
          s.keystrokeEvents++;
        }
      }
      if (remLen > 0) {
        s.deletedChars += remLen;
      }
    },

    getSnapshot(finalCode = '') {
      const ts = Date.now();
      const totalElapsedSec = Math.max(1, Math.round((ts - s.openedAt) / 1000));
      const activeEditSec = Math.max(
        s.firstEditAt ? Math.round((ts - s.firstEditAt) / 1000) : 0,
        Math.round(s.activeIntervalsMs / 1000)
      );
      const codeLen = Math.max(1, String(finalCode || '').trim().length);
      // Exclude baseline starter template (~220 chars) and legitimate built-in snippets
      const effectiveAddedLen = Math.max(40, codeLen - Math.min(220, s.initialLen) - s.snippetChars);
      const externalPasteRatio = clamp(s.externalPasteChars / Math.max(1, codeLen - s.snippetChars), 0, 1);
      const typedRatio = clamp(s.typedChars / effectiveAddedLen, 0, 1.5);
      const editRatio = clamp(s.deletedChars / Math.max(1, s.typedChars + s.externalPasteChars), 0, 1);

      return {
        probCode: s.probCode,
        totalElapsedSec,
        activeEditSec,
        codeLen,
        typedChars: s.typedChars,
        deletedChars: s.deletedChars,
        keystrokeEvents: s.keystrokeEvents,
        backspaceEvents: s.backspaceEvents,
        externalPasteChars: s.externalPasteChars,
        externalPasteCount: s.externalPasteCount,
        internalPasteChars: s.internalPasteChars,
        largestExternalPaste: s.largestExternalPaste,
        snippetChars: s.snippetChars,
        uploadedFile: s.uploadedFile,
        uploadedFileChars: s.uploadedFileChars,
        tabBlurCount: s.tabBlurCount,
        blurThenPasteCount: s.blurThenPasteCount,
        runTestCount: s.runTestCount,
        externalPasteRatio: Number(externalPasteRatio.toFixed(3)),
        typedRatio: Number(clamp(typedRatio, 0, 1).toFixed(3)),
        editRatio: Number(editRatio.toFixed(3)),
        hasTrackedSession: s.keystrokeEvents > 0 || s.externalPasteChars > 0 || s.uploadedFile || totalElapsedSec >= 5,
      };
    },
  };
}

// ============================================================================
//  LAYER 3: STRUCTURAL TOKENIZATION & CLONE FINGERPRINTING
// ============================================================================
export function stripCppCommentsAndStrings(code) {
  let out = '';
  const src = String(code || '');
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '/' && next === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n - 1 && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      out += ' ';
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      out += q;
      i++;
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
      out += q;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function tokenizeNormalizedCpp(code) {
  const clean = stripCppCommentsAndStrings(code)
    .replace(/^\s*#include\s*[<"][^>"]+[>"]/gm, '')
    .replace(/\busing\s+namespace\s+std\s*;/g, '');
  const rawTokens = clean.match(/[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|<<|>>|<=|>=|==|!=|&&|\|\||\+\+|--|->|::|[{}()[\];,.+\-*/%<>=!&|^~?:]/g) || [];
  return rawTokens.map(tok => {
    if (/^\d/.test(tok)) return 'NUM';
    if (/^[A-Za-z_]/.test(tok)) {
      return CPP_KEYWORDS.has(tok) ? tok : 'ID';
    }
    return tok;
  });
}

function fnv1aHex(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (c + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export function computeCodeFingerprint(code) {
  const toks = tokenizeNormalizedCpp(code);
  if (toks.length < 18) return '';
  return 'FP_' + fnv1aHex(toks.join(' ')).toUpperCase();
}

export function computeCodeSimilarity(codeA, codeB) {
  const tA = tokenizeNormalizedCpp(codeA);
  const tB = tokenizeNormalizedCpp(codeB);
  const k = 5;
  if (tA.length < k || tB.length < k) return 0;
  const setA = new Set();
  const setB = new Set();
  for (let i = 0; i <= tA.length - k; i++) setA.add(tA.slice(i, i + k).join(' '));
  for (let i = 0; i <= tB.length - k; i++) setB.add(tB.slice(i, i + k).join(' '));
  let inter = 0;
  for (const sh of setA) if (setB.has(sh)) inter++;
  const union = setA.size + setB.size - inter;
  return union > 0 ? Number((inter / union).toFixed(3)) : 0;
}

// ============================================================================
//  LAYER 2: DEEP STATIC C++17 STYLOMETRY + BEHAVIOR FUSION ANALYZER
// ============================================================================
function extractComments(code) {
  const lines = String(code || '').replace(/\r\n?/g, '\n').split('\n');
  const lineComments = [];
  const blockComments = [];
  const src = String(code || '');
  const blockRe = /\/\*[\s\S]*?\*\//g;
  let bm;
  while ((bm = blockRe.exec(src)) !== null) {
    blockComments.push(bm[0]);
  }
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    // Ignore starter template boilerplate comment
    if (ln.includes('Local Judge ho tro ca freopen') || ln.includes('[Cloud Mode] freopen')) continue;
    const idx = ln.indexOf('//');
    if (idx >= 0) {
      // Avoid matching // inside string literals like "http://"
      const before = ln.slice(0, idx);
      const quoteCount = (before.match(/"/g) || []).length;
      if (quoteCount % 2 === 0) {
        const text = ln.slice(idx).trim();
        if (text.length > 2) lineComments.push({ line: i + 1, text, isFullLine: before.trim().length === 0 });
      }
    }
  }
  return { lineComments, blockComments };
}

export function analyzeSubmissionForAI(rawCode, telemetry = null, options = {}) {
  const code = String(rawCode || '').replace(/\r\n?/g, '\n');
  const lines = code.split('\n');
  const nonEmptyLines = lines.filter(l => l.trim().length > 0);
  const codeNoComments = stripCppCommentsAndStrings(code);
  const activeCodeLines = codeNoComments.split('\n').filter(l => l.trim().length > 0);

  const signals = [];
  const pushSignal = (id, category, severity, weight, label, detail, evidence = '') => {
    signals.push({ id, category, severity, weight, label, detail, evidence: String(evidence || '').slice(0, 140) });
  };

  // ---------------- A. COMMENT STYLOMETRY ----------------
  const { lineComments, blockComments } = extractComments(code);
  const commentLinesCount = lineComments.length + blockComments.reduce((s, b) => s + b.split('\n').length, 0);
  const commentRatio = nonEmptyLines.length > 0 ? commentLinesCount / nonEmptyLines.length : 0;

  let enAiCommentHits = [];
  let viAiCommentHits = [];
  let numberedStepComments = 0;
  let emojiInComments = 0;
  let fullSentenceComments = 0;

  for (const c of lineComments) {
    if (AI_EN_COMMENT_PATTERNS.some(re => re.test(c.text))) enAiCommentHits.push(c.text);
    if (AI_VI_COMMENT_PATTERNS.some(re => re.test(c.text))) viAiCommentHits.push(c.text);
    if (/^\/\/\s*(?:\d+[\.\)]\s+|step\s*\d+|bước\s*\d+)/i.test(c.text)) numberedStepComments++;
    if (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(c.text)) emojiInComments++;
    const body = c.text.replace(/^\/\/\s*/, '');
    if (body.length >= 26 && /^[A-ZÀ-Ỹ]/.test(body) && /\s/.test(body)) fullSentenceComments++;
  }
  for (const b of blockComments) {
    if (/\/\*\*|\bTime Complexity\b|\bSpace Complexity\b|\bĐộ phức tạp\b|\b@param\b|\b@return\b/i.test(b)) {
      enAiCommentHits.push(b.slice(0, 90).replace(/\s+/g, ' '));
    }
  }

  let staticRaw = 0;

  if (enAiCommentHits.length >= 2) {
    const w = clamp(18 + enAiCommentHits.length * 7, 22, 42);
    staticRaw += w;
    pushSignal(
      'en_ai_comments', 'comment', 'high', w,
      `Chú thích kiểu giáo trình tiếng Anh (${enAiCommentHits.length} dòng)`,
      'Học sinh Việt Nam hiếm khi tự viết chuỗi chú thích tiếng Anh chuẩn sách giáo khoa (Time complexity, Base case, Fast I/O, Read input...).',
      enAiCommentHits.slice(0, 2).join(' | ')
    );
  } else if (enAiCommentHits.length === 1) {
    staticRaw += 11;
    pushSignal(
      'en_ai_comment_1', 'comment', 'med', 11,
      'Có chú thích tiếng Anh chuẩn mẫu AI',
      'Xuất hiện cụm chú thích quen thuộc trong output của ChatGPT/Gemini/Claude.',
      enAiCommentHits[0]
    );
  }

  if (viAiCommentHits.length >= 2) {
    const w = clamp(16 + viAiCommentHits.length * 6, 20, 38);
    staticRaw += w;
    pushSignal(
      'vi_ai_comments', 'comment', 'high', w,
      `Chú thích giải thích từng bước kiểu AI tiếng Việt (${viAiCommentHits.length} dòng)`,
      'Cấu trúc chú thích kiểu "Đọc dữ liệu đầu vào", "Khởi tạo...", "Trường hợp cơ sở", "In kết quả" xuất hiện lặp lại rất đặc trưng khi hỏi AI bằng tiếng Việt.',
      viAiCommentHits.slice(0, 2).join(' | ')
    );
  } else if (viAiCommentHits.length === 1 && fullSentenceComments >= 3) {
    staticRaw += 12;
    pushSignal(
      'vi_ai_comment_1', 'comment', 'med', 12,
      'Có chú thích giải thích chuẩn văn phong AI tiếng Việt',
      'Kết hợp nhiều câu chú thích viết hoa đầy đủ giải thích từng đoạn code.',
      viAiCommentHits[0]
    );
  }

  if (numberedStepComments >= 2) {
    const w = clamp(12 + numberedStepComments * 4, 14, 24);
    staticRaw += w;
    pushSignal(
      'numbered_step_comments', 'comment', 'high', w,
      `Chia bước đánh số trong comment (${numberedStepComments} bước)`,
      'AI thường chia lời giải thành các bước // 1. ..., // 2. ..., // Bước 1: ...',
      lineComments.filter(c => /^\/\/\s*(?:\d+[\.\)]\s+|step\s*\d+|bước\s*\d+)/i.test(c.text)).slice(0, 2).map(c => c.text).join(' | ')
    );
  }

  if (fullSentenceComments >= 4 && commentRatio >= 0.14) {
    const w = clamp(10 + Math.round(commentRatio * 40), 12, 22);
    staticRaw += w;
    pushSignal(
      'high_comment_density', 'comment', 'med', w,
      `Mật độ chú thích câu đầy đủ cao (${Math.round(commentRatio * 100)}% số dòng)`,
      `Có ${fullSentenceComments} câu chú thích dài có cấu trúc giải thích từng khối lệnh.`,
      lineComments.filter(c => c.text.length >= 28).slice(0, 2).map(c => c.text).join(' | ')
    );
  }

  if (emojiInComments >= 1) {
    staticRaw += 14;
    pushSignal(
      'emoji_comments', 'comment', 'med', 14,
      'Chứa biểu tượng cảm xúc (Emoji) trong chú thích C++',
      'Hầu như không có học sinh thi HSG nào gõ emoji vào code C++, nhưng LLM thường chèn ✅/⚡/🚀.',
      lineComments.find(c => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(c.text))?.text || ''
    );
  }

  // ---------------- B. IDENTIFIER NAMING STYLOMETRY ----------------
  const identMatches = codeNoComments.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  const customIdents = new Map();
  for (const id of identMatches) {
    if (CPP_KEYWORDS.has(id)) continue;
    if (/^_+$/.test(id)) continue;
    customIdents.set(id, (customIdents.get(id) || 0) + 1);
  }
  const uniqueIdents = Array.from(customIdents.keys());
  const nonSingleIdents = uniqueIdents.filter(x => x.length >= 3);
  const avgIdentLen = uniqueIdents.length
    ? uniqueIdents.reduce((s, x) => s + x.length, 0) / uniqueIdents.length
    : 0;
  const verboseIdents = uniqueIdents.filter(
    x => x.length >= 13 || /^[a-z]+(?:[A-Z][a-z0-9]+){2,}$/.test(x) || /^[a-z]+(?:_[a-z0-9]+){2,}$/.test(x)
  );
  const descriptiveCamel = uniqueIdents.filter(x => /^[a-z]{3,}[A-Z][a-zA-Z0-9]{2,}$/.test(x));

  if (verboseIdents.length >= 3 || (avgIdentLen >= 8.2 && nonSingleIdents.length >= 6)) {
    const w = clamp(12 + verboseIdents.length * 4 + (avgIdentLen >= 9 ? 6 : 0), 14, 28);
    staticRaw += w;
    pushSignal(
      'verbose_identifiers', 'naming', 'high', w,
      `Đặt tên biến/hàm dài chuẩn enterprise (${verboseIdents.length} tên dài, TB ${avgIdentLen.toFixed(1)} ký tự)`,
      'Code HSG thường dùng biến gọn (n, m, a, dp, ans, res); AI thường sinh tên biến mô tả dài kiểu camelCase/snake_case.',
      verboseIdents.slice(0, 5).join(', ')
    );
  } else if (descriptiveCamel.length >= 4 && avgIdentLen >= 6.4) {
    staticRaw += 10;
    pushSignal(
      'camel_naming_pattern', 'naming', 'med', 10,
      `Nhiều tên biến tiếng Anh camelCase đồng nhất (${descriptiveCamel.length} biến)`,
      'Phong cách đặt tên biến tiếng Anh mô tả rất đều đặn.',
      descriptiveCamel.slice(0, 5).join(', ')
    );
  }

  // ---------------- C. HEADERS, EXPLICIT std:: & MODERN LLM IDIOMS ----------------
  const includes = code.match(/^\s*#include\s*<[^>]+>/gm) || [];
  const hasBitsHeader = includes.some(x => x.includes('bits/stdc++.h'));
  const explicitStdMatches = codeNoComments.match(/\bstd::(?:cin|cout|vector|string|max|min|sort|pair|map|set|unordered_map|queue|deque|stack|priority_queue|endl|numeric_limits|accumulate|abs|swap|lower_bound|upper_bound)\b/g) || [];
  const hasUsingStd = /\busing\s+namespace\s+std\s*;/.test(codeNoComments);

  if (!hasBitsHeader && includes.length >= 3) {
    const w = explicitStdMatches.length >= 4 ? 18 : 11;
    staticRaw += w;
    pushSignal(
      'modular_headers_std', 'style', w >= 16 ? 'high' : 'med', w,
      `Tách riêng ${includes.length} thư viện chuẩn${explicitStdMatches.length >= 4 ? ` + dùng std:: (${explicitStdMatches.length} lần)` : ''}`,
      'Khung mẫu HSG·OJ dùng sẵn <bits/stdc++.h> và using namespace std; LLM thường thay bằng nhiều #include rời và tiền tố std::.',
      includes.slice(0, 4).map(x => x.trim()).join(' ')
    );
  } else if (!hasUsingStd && explicitStdMatches.length >= 5) {
    staticRaw += 15;
    pushSignal(
      'explicit_std_everywhere', 'style', 'med', 15,
      `Dùng tiền tố std:: tường minh (${explicitStdMatches.length} lần)`,
      'Bỏ using namespace std; và viết std:: tường minh xuyên suốt toàn bài.',
      explicitStdMatches.slice(0, 5).join(', ')
    );
  }

  // Specific LLM C++ idioms rarely typed by Vietnamese high-schoolers
  const llmIdiomHits = [];
  if (/\bstd::numeric_limits\s*</.test(codeNoComments) || /\bnumeric_limits\s*</.test(codeNoComments)) llmIdiomHits.push('numeric_limits<>');
  if (/\bstatic_cast\s*<\s*(?:long\s+long|int|double)\s*>/.test(codeNoComments)) llmIdiomHits.push('static_cast<>');
  if (/\bios_base::sync_with_stdio\s*\(\s*false\s*\)\s*;\s*\n?\s*cin\.tie\s*\(\s*NULL\s*\)/.test(codeNoComments)) llmIdiomHits.push('ios_base + cin.tie(NULL)');
  if (/\b(?:std::)?accumulate\s*\(/.test(codeNoComments)) llmIdiomHits.push('std::accumulate');
  if (/\b(?:std::)?iota\s*\(/.test(codeNoComments)) llmIdiomHits.push('std::iota');
  if (/\bconstexpr\s+(?:long\s+long|int)\s+[A-Z_]+\b/.test(codeNoComments)) llmIdiomHits.push('constexpr CONST');
  if (/\bsize_t\b/.test(codeNoComments)) llmIdiomHits.push('size_t');
  if (/\bif\s*\(\s*!\s*\(\s*cin\s*>>/.test(codeNoComments) || /\bif\s*\(\s*!\s*(?:std::)?cin\s*>>/.test(codeNoComments)) llmIdiomHits.push('if (!(cin >> ...))');

  if (llmIdiomHits.length >= 2) {
    const w = clamp(10 + llmIdiomHits.length * 5, 14, 24);
    staticRaw += w;
    pushSignal(
      'llm_cpp_idioms', 'idiom', 'high', w,
      `Xuất hiện ${llmIdiomHits.length} mẫu cú pháp C++ đặc trưng của LLM`,
      'Các cụm như ios_base + cin.tie(NULL), numeric_limits, static_cast, if (!(cin >> n)) xuất hiện rất thường xuyên trong code sinh bởi AI.',
      llmIdiomHits.join(', ')
    );
  } else if (llmIdiomHits.length === 1 && activeCodeLines.length >= 16) {
    staticRaw += 6;
    pushSignal(
      'llm_cpp_idiom_1', 'idiom', 'low', 6,
      `Có mẫu cú pháp hay gặp ở LLM (${llmIdiomHits[0]})`,
      'Tín hiệu phụ — chỉ đáng chú ý khi đi kèm các dấu hiệu khác.',
      llmIdiomHits[0]
    );
  }

  // ---------------- D. MECHANICAL FORMATTING & STRUCTURAL UNIFORMITY ----------------
  let indentedLines = 0;
  let fourSpaceAligned = 0;
  let twoSpaceAligned = 0;
  let tabLines = 0;
  let trailingSpaceLines = 0;
  let spacedOps = 0;
  let tightOps = 0;

  for (const ln of lines) {
    if (/[ \t]+$/.test(ln) && ln.trim().length > 0) trailingSpaceLines++;
    const mIndent = ln.match(/^([ \t]+)\S/);
    if (mIndent) {
      indentedLines++;
      const ws = mIndent[1];
      if (ws.includes('\t')) tabLines++;
      else {
        if (ws.length % 4 === 0) fourSpaceAligned++;
        if (ws.length % 2 === 0) twoSpaceAligned++;
      }
    }
  }
  const opSpacedMatches = codeNoComments.match(/[A-Za-z0-9_)\]] (?:==|!=|<=|>=|\+=|-=|=|\+|-|\*) [A-Za-z0-9_(\[]/g) || [];
  const opTightMatches = codeNoComments.match(/[A-Za-z0-9_)\]][=+\-*][A-Za-z0-9_(\[]/g) || [];
  spacedOps = opSpacedMatches.length;
  tightOps = opTightMatches.length;
  const totalOps = spacedOps + tightOps;
  const opUniformity = totalOps >= 8 ? spacedOps / totalOps : 0;

  const indentPerfect = indentedLines >= 14 && tabLines === 0 && (
    fourSpaceAligned / indentedLines >= 0.96 || twoSpaceAligned / indentedLines >= 0.96
  );

  // Check robotic cleanliness only for non-trivial code (>= 24 active lines)
  if (activeCodeLines.length >= 24 && indentPerfect && trailingSpaceLines === 0 && opUniformity >= 0.95) {
    staticRaw += 10;
    pushSignal(
      'mechanical_uniformity', 'style', 'low', 10,
      `Định dạng cơ học hoàn hảo (${activeCodeLines.length} dòng, ${Math.round(opUniformity * 100)}% khoảng trắng toán tử đều tuyệt đối)`,
      '0 khoảng trắng thừa cuối dòng, thụt lề 100% đều đặn và khoảng trắng quanh toán tử nhất quán tuyệt đối — tín hiệu phụ hỗ trợ phân loại.',
      `${indentedLines} dòng thụt lề đều · ${spacedOps}/${totalOps} toán tử có khoảng trắng chuẩn`
    );
  }

  // Blank-line paragraphing + helper function decomposition typical of AI
  const blankLinesCount = lines.filter(l => l.trim() === '').length;
  const blankRatio = lines.length > 0 ? blankLinesCount / lines.length : 0;
  const hasSolveFn = /\bvoid\s+solve\s*\(\s*\)/.test(codeNoComments);
  const defensiveNullGuard = /\bif\s*\(\s*(?:n\s*==\s*0|s\.empty\(\)|a\.empty\(\))\s*\)/.test(codeNoComments);
  if (defensiveNullGuard && activeCodeLines.length >= 16) {
    staticRaw += 7;
    pushSignal(
      'defensive_edge_guard', 'idiom', 'low', 7,
      'Kiểm tra điều kiện rỗng phòng thủ (defensive check)',
      'Đề bài HSG thường cho n >= 1, nhưng AI vẫn hay tự thêm if (n == 0) hoặc if (s.empty()).',
      'if (n == 0 / empty())'
    );
  }
  if (hasSolveFn && blankRatio >= 0.14 && commentLinesCount >= 3 && activeCodeLines.length >= 22) {
    staticRaw += 7;
    pushSignal(
      'textbook_solve_layout', 'style', 'low', 7,
      'Bố cục hàm solve() + phân đoạn dòng trống chuẩn mẫu AI',
      'Chia đoạn đều đặn kèm hàm solve() và chú thích theo khối.',
      `Tỷ lệ dòng trống: ${Math.round(blankRatio * 100)}%`
    );
  }

  // ---------------- E. HUMAN AUTHENTICITY MITIGATORS ----------------
  let humanCredit = 0;
  const humanHits = [];
  for (const re of HUMAN_HSG_IDIOM_PATTERNS) {
    const m = code.match(re);
    if (m) humanHits.push(m[0].trim().slice(0, 36));
  }
  if (humanHits.length >= 2) {
    humanCredit += Math.min(18, humanHits.length * 6);
    pushSignal(
      'human_hsg_idioms', 'human', 'human', -Math.min(18, humanHits.length * 6),
      `Có thói quen lập trình HSG Việt Nam tự nhiên (${humanHits.length} đặc trưng)`,
      'Macro #define/typedef/freopen/biến tiếng Việt hoặc dòng debug bị comment — dấu hiệu tự viết.',
      humanHits.slice(0, 3).join(' · ')
    );
  } else if (humanHits.length === 1) {
    humanCredit += 5;
  }

  if (totalOps >= 8 && opUniformity < 0.72) {
    humanCredit += 8;
    pushSignal(
      'natural_spacing_variance', 'human', 'human', -8,
      'Biến thiên khoảng trắng tự nhiên khi gõ tay',
      'Cách đặt khoảng trắng quanh toán tử linh hoạt không đồng phục kiểu máy.',
      `${Math.round(opUniformity * 100)}% toán tử có cách`
    );
  }

  // Short-code damping: tiny solutions (<= 12 active lines) have too little stylometric evidence
  let shortDamping = 1.0;
  if (activeCodeLines.length <= 8) shortDamping = 0.42;
  else if (activeCodeLines.length <= 13) shortDamping = 0.68;
  else if (activeCodeLines.length <= 18) shortDamping = 0.85;

  const staticScore = Math.round(clamp((staticRaw - humanCredit * 0.8) * shortDamping, 0, 96));

  // ---------------- F. LAYER 1: BEHAVIORAL TELEMETRY SCORING ----------------
  let behaviorScore = null;
  let telemetrySummary = null;

  if (telemetry && telemetry.hasTrackedSession) {
    let behRaw = 0;
    const extRatio = Number(telemetry.externalPasteRatio || 0);
    const typedRatio = Number(telemetry.typedRatio || 0);
    const editRatio = Number(telemetry.editRatio || 0);
    const largestPaste = Number(telemetry.largestExternalPaste || 0);
    const activeSec = Number(telemetry.activeEditSec || 0);
    const totalSec = Number(telemetry.totalElapsedSec || 0);
    const blurThenPaste = Number(telemetry.blurThenPasteCount || 0);
    const tabBlurs = Number(telemetry.tabBlurCount || 0);
    const runTests = Number(telemetry.runTestCount || 0);
    const uploaded = Boolean(telemetry.uploadedFile);

    // 1. Massive external paste burst
    if (extRatio >= 0.75 && largestPaste >= 260) {
      const w = clamp(46 + Math.round((extRatio - 0.75) * 60), 46, 62);
      behRaw += w;
      pushSignal(
        'massive_external_paste', 'behavior', 'high', w,
        `Dán phần lớn code từ ngoài (${Math.round(extRatio * 100)}% mã nguồn, 1 lần dán ${largestPaste} ký tự)`,
        'Gần như toàn bộ lời giải được dán trực tiếp từ clipboard bên ngoài thay vì tự gõ trong trình soạn thảo.',
        `Dán ngoài: ${telemetry.externalPasteChars} ký tự · Gõ tay: ${telemetry.typedChars} ký tự`
      );
    } else if (extRatio >= 0.45 && largestPaste >= 160) {
      const w = clamp(24 + Math.round((extRatio - 0.45) * 50), 24, 42);
      behRaw += w;
      pushSignal(
        'large_external_paste', 'behavior', 'high', w,
        `Dán đoạn code lớn từ ngoài (${Math.round(extRatio * 100)}%, lớn nhất ${largestPaste} ký tự)`,
        'Một phần đáng kể lời giải được copy-paste từ bên ngoài.',
        `Số lần dán ngoài: ${telemetry.externalPasteCount}`
      );
    } else if (largestPaste >= 120) {
      behRaw += 14;
      pushSignal(
        'medium_external_paste', 'behavior', 'med', 14,
        `Có dán đoạn code ngoài (${largestPaste} ký tự)`,
        'Đã phát hiện dán đoạn code trung bình từ bên ngoài trình duyệt.',
        `Tổng dán ngoài: ${telemetry.externalPasteChars} ký tự`
      );
    }

    // 2. Tab switch / window blur immediately followed by large paste!
    if (blurThenPaste >= 1) {
      const w = clamp(18 + (blurThenPaste - 1) * 8, 18, 30);
      behRaw += w;
      pushSignal(
        'blur_then_paste', 'behavior', 'high', w,
        `Chuyển tab/cửa sổ rồi quay lại dán code ngay (${blurThenPaste} lần)`,
        'Hành vi điển hình của việc chuyển sang cửa sổ AI/web khác để copy lời giải rồi dán vào nộp.',
        `Tổng số lần rời tab: ${tabBlurs} · Dán ngay sau khi quay lại: ${blurThenPaste}`
      );
    }

    // 3. Impossible speed: complex code submitted way too fast with minimal typing
    if (activeCodeLines.length >= 20 && totalSec <= 35 && typedRatio < 0.25 && !uploaded) {
      behRaw += 22;
      pushSignal(
        'impossible_speed', 'behavior', 'high', 22,
        `Nộp code dài ${activeCodeLines.length} dòng chỉ sau ${totalSec} giây (gõ tay ${Math.round(typedRatio * 100)}%)`,
        'Thời gian từ lúc mở bài đến lúc nộp quá ngắn so với độ dài mã nguồn.',
        `Mở bài: ${totalSec}s · Chỉnh sửa chủ động: ${activeSec}s`
      );
    }

    // 4. Zero iteration / zero typos on large pasted code
    if (activeCodeLines.length >= 24 && extRatio >= 0.55 && runTests === 0 && editRatio < 0.03) {
      behRaw += 12;
      pushSignal(
        'zero_iteration_paste', 'behavior', 'med', 12,
        'Dán code dài và nộp thẳng không chạy thử / gần như không sửa lỗi',
        'Không có lượt chạy thử mẫu nào và tỷ lệ chỉnh sửa/xóa sau khi dán dưới 3%.',
        `Chạy thử: ${runTests} lần · Tỷ lệ sửa/xóa: ${Math.round(editRatio * 100)}%`
      );
    }

    // 5. File upload note (NEVER penalize alone because students legitimately code in Dev-C++/VS Code!)
    if (uploaded) {
      pushSignal(
        'file_uploaded', 'behavior', 'low', 0,
        'Nộp bằng cách tải tệp .cpp từ máy tính',
        'Học sinh có thể code bằng Dev-C++/VS Code cục bộ nên chỉ dựa vào phân tích tĩnh của mã nguồn.',
        `${telemetry.uploadedFileChars} ký tự tải lên`
      );
    }

    // 6. Strong Human Typing Proof (reduces AI score substantially!)
    let humanBehCredit = 0;
    if (typedRatio >= 0.65 && extRatio < 0.15 && activeSec >= 20 && !uploaded) {
      humanBehCredit += 28;
      pushSignal(
        'verified_manual_typing', 'human', 'human', -28,
        `Xác nhận tự gõ tay trực tiếp (${Math.round(typedRatio * 100)}% mã nguồn trong ${activeSec}s)`,
        'Học sinh gõ từng ký tự trực tiếp trên trình soạn thảo với nhịp độ tự nhiên.',
        `${telemetry.keystrokeEvents} lượt gõ · ${telemetry.backspaceEvents} lần sửa/xóa`
      );
    } else if (typedRatio >= 0.45 && extRatio < 0.25 && activeSec >= 15 && !uploaded) {
      humanBehCredit += 14;
      pushSignal(
        'partial_manual_typing', 'human', 'human', -14,
        `Phần lớn mã nguồn được gõ trực tiếp (${Math.round(typedRatio * 100)}%)`,
        'Có quá trình gõ và chỉnh sửa trực tiếp trên IDE.',
        `${telemetry.keystrokeEvents} lượt gõ`
      );
    }
    if (editRatio >= 0.08 && telemetry.backspaceEvents >= 8 && extRatio < 0.35) {
      humanBehCredit += 8;
    }
    if (runTests >= 2 && extRatio < 0.4) {
      humanBehCredit += 5;
    }

    behaviorScore = uploaded
      ? null
      : Math.round(clamp(behRaw - humanBehCredit * 0.6, 0, 100));

    telemetrySummary = {
      totalElapsedSec: totalSec,
      activeEditSec: activeSec,
      typedRatio,
      externalPasteRatio: extRatio,
      largestExternalPaste: largestPaste,
      externalPasteCount: Number(telemetry.externalPasteCount || 0),
      blurThenPasteCount: blurThenPaste,
      tabBlurCount: tabBlurs,
      editRatio,
      runTestCount: runTests,
      uploadedFile: uploaded,
      snippetChars: Number(telemetry.snippetChars || 0),
    };
  }

  // ---------------- G. OPTIONAL REFERENCE SIMILARITY ----------------
  let refSimilarity = 0;
  if (options.referenceCode) {
    refSimilarity = computeCodeSimilarity(code, options.referenceCode);
    if (refSimilarity >= 0.84 && activeCodeLines.length >= 16) {
      const w = 22;
      staticRaw += w;
      pushSignal(
        'high_ref_similarity', 'idiom', 'high', w,
        `Cấu trúc trùng khớp cao với code mẫu (${Math.round(refSimilarity * 100)}%)`,
        'Chuỗi token cấu trúc gần giống hệt lời giải chuẩn.',
        `Jaccard 5-shingle: ${Math.round(refSimilarity * 100)}%`
      );
    }
  }

  // ---------------- H. CALIBRATED FINAL SCORE FUSION ----------------
  let finalScore = staticScore;
  let source = 'static_only';
  let confidence = activeCodeLines.length >= 20 ? 'medium' : 'low';

  if (behaviorScore !== null) {
    source = 'hybrid';
    confidence = 'high';
    const extRatio = telemetrySummary?.externalPasteRatio || 0;
    const typedRatio = telemetrySummary?.typedRatio || 0;

    if (typedRatio >= 0.65 && extRatio < 0.15 && (telemetrySummary?.activeEditSec || 0) >= 20) {
      // Strong proof student typed manually: dampen static false positives!
      finalScore = Math.round(clamp(staticScore * 0.45 + behaviorScore * 0.25, 0, 58));
    } else if (staticScore >= 42 && behaviorScore >= 48) {
      // Both AI stylometry AND paste/blur behavior triggered -> strong synergy!
      const combined = 0.52 * staticScore + 0.48 * behaviorScore + 14;
      finalScore = Math.round(clamp(combined, 0, 99));
    } else if (behaviorScore >= 60 && staticScore < 42) {
      // Stripped comments / obfuscated paste: behavior leads, static anchors
      finalScore = Math.round(clamp(behaviorScore * 0.72 + staticScore * 0.32, 0, 92));
    } else {
      finalScore = Math.round(clamp(staticScore * 0.55 + behaviorScore * 0.45, 0, 98));
    }
  } else {
    // Static-only (or uploaded .cpp file)
    if (refSimilarity >= 0.84 && activeCodeLines.length >= 16) {
      finalScore = Math.round(clamp(staticScore + 18, 0, 96));
    }
    if (enAiCommentHits.length + viAiCommentHits.length >= 3 || verboseIdents.length >= 4) {
      confidence = 'high';
    }
  }

  // Sort signals: strongest positive AI indicators first, human mitigators last
  signals.sort((a, b) => b.weight - a.weight);

  const risk = getAiRiskMeta(finalScore);
  const topPositive = signals.filter(x => x.weight > 0).slice(0, 3);
  const topReasons = topPositive.length
    ? topPositive.map(x => x.label).join(' · ')
    : (signals.some(x => x.weight < 0)
        ? 'Phong cách & thao tác gõ tự nhiên như học sinh tự làm'
        : 'Không phát hiện dấu hiệu AI bất thường');

  const summary = `${risk.icon} ${finalScore}% (${risk.label}) — ${topReasons}`;

  return {
    score: finalScore,
    riskLevel: risk.level,
    riskLabel: risk.label,
    staticScore,
    behaviorScore,
    confidence,
    source,
    summary,
    topReasons: topReasons.slice(0, 260),
    signals: signals.slice(0, 10),
    telemetrySummary,
    codeFingerprint: computeCodeFingerprint(code),
    metrics: {
      totalLines: lines.length,
      nonEmptyLines: nonEmptyLines.length,
      activeCodeLines: activeCodeLines.length,
      commentLines: commentLinesCount,
      commentRatio: Number(commentRatio.toFixed(3)),
      avgIdentLen: Number(avgIdentLen.toFixed(2)),
      verboseIdentCount: verboseIdents.length,
      explicitStdCount: explicitStdMatches.length,
      refSimilarity,
    },
  };
}
