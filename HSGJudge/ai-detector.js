// ============================================================================
//  HSG·OJ — Multi-Layer Anti-AI Cheating Detection Engine v2 (C++17)
//  - NEVER blocks student submissions; silently computes an AI probability
//    percentage (0–100%) + explainable signal breakdown for Admins ONLY.
//  - Layer 1: Precision Away-Time vs Code-Length Behavioral Telemetry
//      * Measures exact duration between leaving tab (blur/hidden) and
//        returning to paste (awaySec), compared against minimum plausible
//        human C++ coding time for that exact code size & line count.
//      * Fairly distinguishes legitimate external IDE coders (Dev-C++ /
//        VS Code users who leave for 4–15 min and paste natural HSG code)
//        from rapid AI copy-pasters (leave 12–30s and paste 40+ lines!).
//      * Detects rapid full-file replacement loops (WA -> AI fix -> paste).
//      * Excludes internal copy-paste, starter template, and built-in snippets.
//  - Layer 2: Deep C++17 Static Stylometry & Cross-Verification Guardrails
//      * English/Vietnamese LLM comments, enterprise naming, modular headers,
//        LLM C++ idioms, mechanical formatting, VN HSG human mitigators,
//        short-code damping, and multi-signal cross-verification before >=70%.
//  - Layer 3: Normalized AST-Token Structural Fingerprinting (Clone Detection).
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

const HUMAN_HSG_IDIOM_PATTERNS = [
  /^\s*#define\s+(?:ll|pb|fi|se|mp|pii|pll|all|sz|FOR|FORD|REP|el|endl)\b/m,
  /^\s*typedef\s+long\s+long\s+ll\s*;/m,
  /^\s*(?:const\s+int|int)\s+(?:maxn|maxN|MAXN|NMAX|oo)\s*=\s*/m,
  /\bfreopen\s*\(\s*"[^"]+\.INP"\s*,\s*"r"\s*,\s*stdin\s*\)/i,
  /\b(?:kq|dem|tong|gtln|gtnn|luu|nhap|xuat|kt|ktra|snt|ucln|bcnn|dapan)\b/,
  /^\s*\/\/\s*(?:cout|cerr|printf|for|if|while)\b/m,
];

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function formatSecBrief(secRaw) {
  const s = Math.max(0, Math.round(Number(secRaw) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r > 0 ? `${m}p${String(r).padStart(2, '0')}s` : `${m} phút`;
}

// Minimum plausible time (seconds) for a strong HSG student to write & test a C++ block
// from scratch (even in an external IDE like Dev-C++ or VS Code).
export function estimateMinPlausibleCodingSec(nonWsCodeChars, nonEmptyLines) {
  const chars = Math.max(0, Number(nonWsCodeChars) || 0);
  const lines = Math.max(0, Number(nonEmptyLines) || 0);
  if (chars < 40) return 8;
  // Strong human CP coder averages ~3.5–4.5 non-whitespace C++ chars/sec + ~0.85s thinking per line
  return Math.max(14, Math.round(chars / 4.4 + lines * 0.85));
}

function measureNonWsCode(rawText) {
  const clean = stripCppCommentsAndStrings(String(rawText || ''));
  const lines = clean.split('\n').filter(l => l.trim().length > 0);
  const nonWs = clean.replace(/\s+/g, '');
  return { nonWsChars: nonWs.length, nonEmptyLines: lines.length };
}

export function getAiRiskMeta(scoreRaw) {
  const score = Math.round(clamp(Number(scoreRaw) || 0, 0, 100));
  if (score >= 85) {
    return { score, level: 'critical', label: 'Rất cao (Nghi AI)', shortLabel: 'Rất cao', icon: '🔴', cls: 'ai-risk-critical', color: '#dc2626' };
  }
  if (score >= 70) {
    return { score, level: 'high', label: 'Nghi ngờ cao', shortLabel: 'Cao', icon: '🟠', cls: 'ai-risk-high', color: '#ea580c' };
  }
  if (score >= 50) {
    return { score, level: 'medium', label: 'Nghi ngờ TB', shortLabel: 'Trung bình', icon: '🟡', cls: 'ai-risk-medium', color: '#d97706' };
  }
  if (score >= 25) {
    return { score, level: 'low', label: 'Ít dấu hiệu', shortLabel: 'Thấp', icon: '🔵', cls: 'ai-risk-low', color: '#2563eb' };
  }
  return { score, level: 'clean', label: 'An toàn / Tự code', shortLabel: 'An toàn', icon: '🟢', cls: 'ai-risk-clean', color: '#16a34a' };
}

// ============================================================================
//  LAYER 1: PRECISION AWAY-TIME VS CODE-LENGTH BEHAVIOR TRACKER
// ============================================================================
export function createEditorBehaviorTracker(probCode, initialCode = '') {
  const now = Date.now();
  const s = {
    probCode: String(probCode || ''),
    openedAt: now,
    firstEditAt: 0,
    lastEditAt: 0,
    // Deduplicated blur/focus away-time tracker
    isAway: false,
    awayStartTs: 0,
    lastReturnTs: now,
    lastAwayDurationSec: 0,
    lastAwayUsedByPaste: false,
    totalAwaySec: 0,
    awayEpisodesCount: 0,
    // Editing stats
    initialLen: String(initialCode || '').length,
    typedChars: 0,
    deletedChars: 0,
    keystrokeEvents: 0,
    backspaceEvents: 0,
    externalPasteChars: 0,
    externalPasteCount: 0,
    internalPasteChars: 0,
    largestExternalPaste: 0,
    largestExternalNonWs: 0,
    snippetChars: 0,
    templateResetCount: 0,
    uploadedFile: false,
    uploadedFileChars: 0,
    tabBlurCount: 0,
    blurThenPasteCount: 0,
    fastFullReplaceCount: 0,
    runTestCount: 0,
    internalClipboard: '',
    pasteTimeline: [], // Detailed chronological list of external pastes (>= 60 chars)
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

  const closeAwayIfOpen = (ts) => {
    if (!s.isAway || !s.awayStartTs) return;
    const rawMs = Math.max(0, ts - s.awayStartTs);
    const durSec = Math.max(1, Math.round(rawMs / 1000));
    s.isAway = false;
    s.awayStartTs = 0;
    s.lastReturnTs = ts;
    s.lastAwayDurationSec = durSec;
    s.lastAwayUsedByPaste = false;
    s.totalAwaySec += durSec;
    s.awayEpisodesCount++;
  };

  return {
    markInternalCopy(text) {
      s.internalClipboard = String(text || '');
    },

    markSnippetInserted(text) {
      s.snippetChars += String(text || '').length;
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
      const ts = Date.now();
      if (s.isAway) return; // Deduplicate visibilitychange + window.blur firing together
      s.isAway = true;
      s.awayStartTs = ts;
      s.tabBlurCount++;
    },

    markFocus() {
      closeAwayIfOpen(Date.now());
    },

    onCodeMirrorChange(changeObj, currentDocLen = 0) {
      if (!changeObj) return;
      const origin = String(changeObj.origin || '');
      if (origin === 'setValue' || origin === 'hsg-snippet' || origin === 'hsg-template' || origin === 'hsg-format') {
        return;
      }

      const ts = Date.now();
      // If user managed to paste before focus event fired, close away timer right now!
      if (s.isAway) closeAwayIfOpen(ts);

      const insertedText = Array.isArray(changeObj.text) ? changeObj.text.join('\n') : '';
      const removedText = Array.isArray(changeObj.removed) ? changeObj.removed.join('\n') : '';
      const insLen = insertedText.length;
      const remLen = removedText.length;

      bumpActivity(ts);

      const recordExternalPaste = (textStr, rawLen) => {
        s.externalPasteChars += rawLen;
        if (rawLen >= 30) s.externalPasteCount++;
        if (rawLen > s.largestExternalPaste) s.largestExternalPaste = rawLen;

        const { nonWsChars, nonEmptyLines } = measureNonWsCode(textStr);
        if (nonWsChars > s.largestExternalNonWs) s.largestExternalNonWs = nonWsChars;

        const sinceReturnSec = Math.max(0, Math.round((ts - s.lastReturnTs) / 1000));
        const linkedToRecentReturn = s.awayEpisodesCount > 0 && sinceReturnSec <= 45 && !s.lastAwayUsedByPaste;
        const awaySec = linkedToRecentReturn ? s.lastAwayDurationSec : 0;
        if (linkedToRecentReturn && rawLen >= 80) s.lastAwayUsedByPaste = true;

        const sinceOpenSec = Math.max(1, Math.round((ts - s.openedAt) / 1000));
        const minPlausibleSec = estimateMinPlausibleCodingSec(nonWsChars, nonEmptyLines);
        const prevDocLen = Math.max(0, Number(currentDocLen || 0) - rawLen + remLen);
        const isFullReplace = rawLen >= 200 && (remLen >= Math.max(150, prevDocLen * 0.65) || prevDocLen <= 260);

        if (rawLen >= 90 && linkedToRecentReturn) {
          s.blurThenPasteCount++;
          if (isFullReplace && awaySec > 0 && awaySec < Math.min(55, minPlausibleSec * 0.45)) {
            s.fastFullReplaceCount++;
          }
        }

        if (rawLen >= 60) {
          const effSec = awaySec > 0 ? awaySec : sinceOpenSec;
          const cps = Number((nonWsChars / Math.max(1, effSec)).toFixed(1));
          s.pasteTimeline.push({
            len: rawLen,
            nonWs: nonWsChars,
            lines: nonEmptyLines,
            awaySec,
            cumAwaySec: s.totalAwaySec,
            sinceOpenSec,
            sinceReturnSec,
            minPlausibleSec,
            cps,
            isFullReplace,
            ts,
          });
          if (s.pasteTimeline.length > 6) {
            // Keep the 6 most significant (largest) paste events
            s.pasteTimeline.sort((a, b) => b.nonWs - a.nonWs);
            s.pasteTimeline.length = 6;
            s.pasteTimeline.sort((a, b) => a.ts - b.ts);
          }
        }
      };

      if (origin === 'paste') {
        const cleanIns = insertedText.trim();
        const isInternal = cleanIns.length > 0 && s.internalClipboard.trim() === cleanIns;
        if (isInternal) s.internalPasteChars += insLen;
        else recordExternalPaste(insertedText, insLen);
        return;
      }

      if (origin === '+delete' || (remLen > 0 && insLen === 0)) {
        s.deletedChars += remLen;
        s.backspaceEvents++;
        return;
      }

      if (insLen > 0) {
        if (insLen <= 12) {
          s.typedChars += insLen;
          s.keystrokeEvents++;
        } else if (origin === '+input') {
          recordExternalPaste(insertedText, insLen);
        } else {
          s.typedChars += Math.min(insLen, 16);
          s.keystrokeEvents++;
        }
      }
      if (remLen > 0) s.deletedChars += remLen;
    },

    getSnapshot(finalCode = '') {
      const ts = Date.now();
      if (s.isAway) closeAwayIfOpen(ts);

      const totalElapsedSec = Math.max(1, Math.round((ts - s.openedAt) / 1000));
      const activeEditSec = Math.max(
        s.firstEditAt ? Math.round((ts - s.firstEditAt) / 1000) : 0,
        Math.round(s.activeIntervalsMs / 1000)
      );
      const codeLen = Math.max(1, String(finalCode || '').trim().length);
      const { nonWsChars: finalNonWs, nonEmptyLines: finalNonEmpty } = measureNonWsCode(finalCode);
      const effectiveAddedLen = Math.max(40, codeLen - Math.min(220, s.initialLen) - s.snippetChars);
      const externalPasteRatio = clamp(s.externalPasteChars / Math.max(1, codeLen - s.snippetChars), 0, 1);
      const typedRatio = clamp(s.typedChars / effectiveAddedLen, 0, 1);
      const editRatio = clamp(s.deletedChars / Math.max(1, s.typedChars + s.externalPasteChars), 0, 1);

      // Find the dominant external paste event (largest non-whitespace code paste)
      const dominantPaste = s.pasteTimeline.length
        ? s.pasteTimeline.reduce((best, cur) => (cur.nonWs > best.nonWs ? cur : best), s.pasteTimeline[0])
        : null;

      return {
        probCode: s.probCode,
        totalElapsedSec,
        activeEditSec,
        totalAwaySec: s.totalAwaySec,
        awayEpisodesCount: s.awayEpisodesCount,
        lastAwayDurationSec: s.lastAwayDurationSec,
        codeLen,
        finalNonWs,
        finalNonEmpty,
        typedChars: s.typedChars,
        deletedChars: s.deletedChars,
        keystrokeEvents: s.keystrokeEvents,
        backspaceEvents: s.backspaceEvents,
        externalPasteChars: s.externalPasteChars,
        externalPasteCount: s.externalPasteCount,
        internalPasteChars: s.internalPasteChars,
        largestExternalPaste: s.largestExternalPaste,
        largestExternalNonWs: s.largestExternalNonWs,
        snippetChars: s.snippetChars,
        uploadedFile: s.uploadedFile,
        uploadedFileChars: s.uploadedFileChars,
        tabBlurCount: s.tabBlurCount,
        blurThenPasteCount: s.blurThenPasteCount,
        fastFullReplaceCount: s.fastFullReplaceCount,
        runTestCount: s.runTestCount,
        externalPasteRatio: Number(externalPasteRatio.toFixed(3)),
        typedRatio: Number(typedRatio.toFixed(3)),
        editRatio: Number(editRatio.toFixed(3)),
        dominantPaste,
        pasteTimeline: s.pasteTimeline.slice(-4).map(ev => ({
          len: ev.len,
          nonWs: ev.nonWs,
          lines: ev.lines,
          awaySec: ev.awaySec,
          sinceOpenSec: ev.sinceOpenSec,
          minPlausibleSec: ev.minPlausibleSec,
          cps: ev.cps,
          isFullReplace: ev.isFullReplace,
        })),
        hasTrackedSession: s.keystrokeEvents > 0 || s.externalPasteChars > 0 || s.uploadedFile || totalElapsedSec >= 4,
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
    if (/^[A-Za-z_]/.test(tok)) return CPP_KEYWORDS.has(tok) ? tok : 'ID';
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
//  LAYER 2: DEEP STATIC STYLOMETRY + AWAY-TIME PHYSICS FUSION + VERIFICATION
// ============================================================================
function extractComments(code) {
  const lines = String(code || '').replace(/\r\n?/g, '\n').split('\n');
  const lineComments = [];
  const blockComments = [];
  const src = String(code || '');
  const blockRe = /\/\*[\s\S]*?\*\//g;
  let bm;
  while ((bm = blockRe.exec(src)) !== null) blockComments.push(bm[0]);

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (ln.includes('Local Judge ho tro ca freopen') || ln.includes('[Cloud Mode] freopen')) continue;
    const idx = ln.indexOf('//');
    if (idx >= 0) {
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
  const finalNonWs = codeNoComments.replace(/\s+/g, '').length;

  const signals = [];
  const pushSignal = (id, category, severity, weight, label, detail, evidence = '') => {
    signals.push({ id, category, severity, weight, label, detail, evidence: String(evidence || '').slice(0, 160) });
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
    pushSignal('en_ai_comment_1', 'comment', 'med', 11, 'Có chú thích tiếng Anh chuẩn mẫu AI', 'Xuất hiện cụm chú thích quen thuộc trong output của ChatGPT/Gemini/Claude.', enAiCommentHits[0]);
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
    pushSignal('vi_ai_comment_1', 'comment', 'med', 12, 'Có chú thích giải thích chuẩn văn phong AI tiếng Việt', 'Kết hợp nhiều câu chú thích viết hoa đầy đủ giải thích từng đoạn code.', viAiCommentHits[0]);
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
      `Có ${fullSentenceComments} câu chú thích dài giải thích từng khối lệnh.`,
      lineComments.filter(c => c.text.length >= 28).slice(0, 2).map(c => c.text).join(' | ')
    );
  }

  if (emojiInComments >= 1) {
    staticRaw += 14;
    pushSignal('emoji_comments', 'comment', 'med', 14, 'Chứa biểu tượng cảm xúc (Emoji) trong chú thích C++', 'LLM thường chèn ✅/⚡/🚀 vào comment, hiếm thấy khi học sinh tự gõ C++.', lineComments.find(c => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(c.text))?.text || '');
  }

  // ---------------- B. IDENTIFIER NAMING STYLOMETRY ----------------
  const identMatches = codeNoComments.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  const customIdents = new Map();
  for (const id of identMatches) {
    if (CPP_KEYWORDS.has(id) || /^_+$/.test(id)) continue;
    customIdents.set(id, (customIdents.get(id) || 0) + 1);
  }
  const uniqueIdents = Array.from(customIdents.keys());
  const nonSingleIdents = uniqueIdents.filter(x => x.length >= 3);
  const avgIdentLen = uniqueIdents.length ? uniqueIdents.reduce((s, x) => s + x.length, 0) / uniqueIdents.length : 0;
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
    pushSignal('camel_naming_pattern', 'naming', 'med', 10, `Nhiều tên biến tiếng Anh camelCase đồng nhất (${descriptiveCamel.length} biến)`, 'Phong cách đặt tên biến tiếng Anh mô tả rất đều đặn.', descriptiveCamel.slice(0, 5).join(', '));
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
    pushSignal('explicit_std_everywhere', 'style', 'med', 15, `Dùng tiền tố std:: tường minh (${explicitStdMatches.length} lần)`, 'Bỏ using namespace std; và viết std:: tường minh xuyên suốt toàn bài.', explicitStdMatches.slice(0, 5).join(', '));
  }

  const llmIdiomHits = [];
  if (/\b(?:std::)?numeric_limits\s*</.test(codeNoComments)) llmIdiomHits.push('numeric_limits<>');
  if (/\bstatic_cast\s*<\s*(?:long\s+long|int|double)\s*>/.test(codeNoComments)) llmIdiomHits.push('static_cast<>');
  if (/\bios_base::sync_with_stdio\s*\(\s*false\s*\)\s*;\s*\n?\s*(?:std::)?cin\.tie\s*\(\s*NULL\s*\)/.test(codeNoComments)) llmIdiomHits.push('ios_base + cin.tie(NULL)');
  if (/\b(?:std::)?accumulate\s*\(/.test(codeNoComments)) llmIdiomHits.push('std::accumulate');
  if (/\b(?:std::)?iota\s*\(/.test(codeNoComments)) llmIdiomHits.push('std::iota');
  if (/\bconstexpr\s+(?:long\s+long|int)\s+[A-Z_]+\b/.test(codeNoComments)) llmIdiomHits.push('constexpr CONST');
  if (/\bsize_t\b/.test(codeNoComments)) llmIdiomHits.push('size_t');
  if (/\bif\s*\(\s*!\s*\(\s*(?:std::)?cin\s*>>/.test(codeNoComments) || /\bif\s*\(\s*!\s*(?:std::)?cin\s*>>/.test(codeNoComments)) llmIdiomHits.push('if (!(cin >> ...))');

  if (llmIdiomHits.length >= 2) {
    const w = clamp(10 + llmIdiomHits.length * 5, 14, 24);
    staticRaw += w;
    pushSignal('llm_cpp_idioms', 'idiom', 'high', w, `Xuất hiện ${llmIdiomHits.length} mẫu cú pháp C++ đặc trưng của LLM`, 'Các cụm như ios_base + cin.tie(NULL), numeric_limits, static_cast, if (!(cin >> n)) xuất hiện rất thường xuyên trong code sinh bởi AI.', llmIdiomHits.join(', '));
  } else if (llmIdiomHits.length === 1 && activeCodeLines.length >= 16) {
    staticRaw += 6;
    pushSignal('llm_cpp_idiom_1', 'idiom', 'low', 6, `Có mẫu cú pháp hay gặp ở LLM (${llmIdiomHits[0]})`, 'Tín hiệu phụ — chỉ đáng chú ý khi đi kèm các dấu hiệu khác.', llmIdiomHits[0]);
  }

  // ---------------- D. MECHANICAL FORMATTING & DEFENSIVE GUARDS ----------------
  let indentedLines = 0, fourSpaceAligned = 0, twoSpaceAligned = 0, tabLines = 0, trailingSpaceLines = 0;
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
  const spacedOps = (codeNoComments.match(/[A-Za-z0-9_)\]] (?:==|!=|<=|>=|\+=|-=|=|\+|-|\*) [A-Za-z0-9_(\[]/g) || []).length;
  const tightOps = (codeNoComments.match(/[A-Za-z0-9_)\]][=+\-*][A-Za-z0-9_(\[]/g) || []).length;
  const totalOps = spacedOps + tightOps;
  const opUniformity = totalOps >= 8 ? spacedOps / totalOps : 0;
  const indentPerfect = indentedLines >= 14 && tabLines === 0 && (fourSpaceAligned / indentedLines >= 0.96 || twoSpaceAligned / indentedLines >= 0.96);

  if (activeCodeLines.length >= 24 && indentPerfect && trailingSpaceLines === 0 && opUniformity >= 0.95) {
    staticRaw += 10;
    pushSignal('mechanical_uniformity', 'style', 'low', 10, `Định dạng cơ học hoàn hảo (${activeCodeLines.length} dòng, ${Math.round(opUniformity * 100)}% toán tử có cách)`, '0 khoảng trắng thừa cuối dòng, thụt lề 100% đều đặn — tín hiệu phụ hỗ trợ phân loại.', `${indentedLines} dòng thụt lề đều · ${spacedOps}/${totalOps} toán tử`);
  }

  const blankRatio = lines.length > 0 ? lines.filter(l => l.trim() === '').length / lines.length : 0;
  if (/\bif\s*\(\s*(?:n\s*==\s*0|s\.empty\(\)|a\.empty\(\))\s*\)/.test(codeNoComments) && activeCodeLines.length >= 16) {
    staticRaw += 7;
    pushSignal('defensive_edge_guard', 'idiom', 'low', 7, 'Kiểm tra điều kiện rỗng phòng thủ (defensive check)', 'Đề bài HSG thường cho n >= 1, nhưng AI hay tự thêm if (n == 0) hoặc if (s.empty()).', 'if (n == 0 / empty())');
  }
  if (/\bvoid\s+solve\s*\(\s*\)/.test(codeNoComments) && blankRatio >= 0.14 && commentLinesCount >= 3 && activeCodeLines.length >= 22) {
    staticRaw += 7;
    pushSignal('textbook_solve_layout', 'style', 'low', 7, 'Bố cục hàm solve() + phân đoạn dòng trống chuẩn mẫu AI', 'Chia đoạn đều đặn kèm hàm solve() và chú thích theo khối.', `Tỷ lệ dòng trống: ${Math.round(blankRatio * 100)}%`);
  }

  // ---------------- E. HUMAN HSG AUTHENTICITY MITIGATORS ----------------
  let humanCredit = 0;
  const humanHits = [];
  for (const re of HUMAN_HSG_IDIOM_PATTERNS) {
    const m = code.match(re);
    if (m) humanHits.push(m[0].trim().slice(0, 36));
  }
  if (humanHits.length >= 2) {
    const hc = Math.min(18, humanHits.length * 6);
    humanCredit += hc;
    pushSignal('human_hsg_idioms', 'human', 'human', -hc, `Có thói quen lập trình HSG Việt Nam tự nhiên (${humanHits.length} đặc trưng)`, 'Macro #define/typedef/freopen/biến tiếng Việt hoặc dòng debug bị comment — dấu hiệu tự viết.', humanHits.slice(0, 3).join(' · '));
  } else if (humanHits.length === 1) {
    humanCredit += 5;
  }
  if (totalOps >= 8 && opUniformity < 0.72) {
    humanCredit += 8;
    pushSignal('natural_spacing_variance', 'human', 'human', -8, 'Biến thiên khoảng trắng tự nhiên khi gõ tay', 'Cách đặt khoảng trắng quanh toán tử linh hoạt không đồng phục kiểu máy.', `${Math.round(opUniformity * 100)}% toán tử có cách`);
  }

  let shortDamping = 1.0;
  if (activeCodeLines.length <= 8) shortDamping = 0.42;
  else if (activeCodeLines.length <= 13) shortDamping = 0.68;
  else if (activeCodeLines.length <= 18) shortDamping = 0.85;

  const staticScore = Math.round(clamp((staticRaw - humanCredit * 0.8) * shortDamping, 0, 96));

  // ---------------- F. LAYER 1: AWAY-TIME VS CODE-LENGTH BEHAVIOR SCORING ----------------
  let behaviorScore = null;
  let telemetrySummary = null;
  let externalIdePlausible = false;
  let hasImpossibleSpeedProof = false;

  if (telemetry && telemetry.hasTrackedSession) {
    let behRaw = 0;
    const extRatio = Number(telemetry.externalPasteRatio || 0);
    const typedRatio = Number(telemetry.typedRatio || 0);
    const editRatio = Number(telemetry.editRatio || 0);
    const largestPaste = Number(telemetry.largestExternalPaste || 0);
    const activeSec = Number(telemetry.activeEditSec || 0);
    const totalSec = Number(telemetry.totalElapsedSec || 0);
    const totalAwaySec = Number(telemetry.totalAwaySec || 0);
    const blurThenPaste = Number(telemetry.blurThenPasteCount || 0);
    const fastFullReplace = Number(telemetry.fastFullReplaceCount || 0);
    const tabBlurs = Number(telemetry.tabBlurCount || 0);
    const runTests = Number(telemetry.runTestCount || 0);
    const uploaded = Boolean(telemetry.uploadedFile);
    const dom = telemetry.dominantPaste || null;

    // Synthesize dominant paste physics even when called from Admin Sandbox / legacy telemetry!
    const domNonWs = dom ? Number(dom.nonWs || 0) : Math.round(largestPaste * 0.68);
    const domLines = dom ? Number(dom.lines || 0) : Math.max(1, Math.round(activeCodeLines.length * extRatio));
    const domAwaySec = dom ? Number(dom.awaySec || 0) : Number(telemetry.lastAwayDurationSec || totalAwaySec || 0);
    const domSinceOpen = dom ? Number(dom.sinceOpenSec || totalSec) : totalSec;
    const domMinPlausible = dom
      ? Number(dom.minPlausibleSec || estimateMinPlausibleCodingSec(domNonWs, domLines))
      : estimateMinPlausibleCodingSec(domNonWs, domLines);

    // Effective time available outside the browser editor to write the pasted block
    const workOutsideSec = domAwaySec > 0 ? domAwaySec : (totalAwaySec > 0 ? totalAwaySec : domSinceOpen);
    const effectiveCps = domNonWs > 0 ? Number((domNonWs / Math.max(1, workOutsideSec)).toFixed(1)) : 0;
    const timeRatio = domMinPlausible > 0 ? Number((workOutsideSec / domMinPlausible).toFixed(2)) : 1;

    if (extRatio >= 0.40 && domNonWs >= 140 && !uploaded) {
      // CORE CHECK: Compare time away (exit -> return & paste) vs code length!
      if (workOutsideSec < domMinPlausible * 0.35 && effectiveCps >= 11.0 && domLines >= 9) {
        // PHYSICALLY IMPOSSIBLE to hand-code even in external Dev-C++ in this tiny window!
        hasImpossibleSpeedProof = true;
        const speedMult = (effectiveCps / 4.4).toFixed(1);
        const w = clamp(54 + Math.round(Math.min(28, effectiveCps * 0.9)), 54, 82);
        behRaw += w;
        pushSignal(
          'impossible_away_paste', 'behavior', 'high', w,
          `Thoát ${formatSecBrief(workOutsideSec)} → dán ${domNonWs} ký tự mã (${domLines} dòng) ≈ ${effectiveCps} ký tự/s`,
          `Quá ngắn so với độ dài đáp án (tự code ở Dev-C++/VS Code ngoài cần tối thiểu ~${formatSecBrief(domMinPlausible)}; tốc độ này nhanh gấp ~${speedMult}× sức gõ thật!).`,
          `Ngoài tab: ${formatSecBrief(workOutsideSec)} / Ngưỡng tối thiểu: ${formatSecBrief(domMinPlausible)} · Tỷ lệ dán: ${Math.round(extRatio * 100)}%`
        );
      } else if (workOutsideSec < domMinPlausible * 0.70 && effectiveCps >= 6.8 && domLines >= 10) {
        // Suspiciously fast external paste (faster than realistic coding + thinking)
        const w = clamp(32 + Math.round((0.70 - timeRatio) * 45), 32, 54);
        behRaw += w;
        pushSignal(
          'fast_away_paste', 'behavior', 'high', w,
          `Thời gian ở ngoài ngắn (${formatSecBrief(workOutsideSec)}) so với đoạn dán ${domNonWs} ký tự (${effectiveCps} ký tự/s)`,
          `Ước tính để tự suy nghĩ và viết ${domLines} dòng C++ này ở IDE ngoài thường cần ít nhất ~${formatSecBrief(domMinPlausible)}.`,
          `Ngoài tab: ${formatSecBrief(workOutsideSec)} · Tỷ lệ dán: ${Math.round(extRatio * 100)}% · Rời tab: ${tabBlurs} lần`
        );
      } else if (workOutsideSec >= domMinPlausible * 0.85) {
        // FAIRNESS RULE: Student spent PLENTY of time outside tab (e.g. 4–12 min in Dev-C++ / VS Code)!
        externalIdePlausible = true;
        // Mild note only (+8 instead of +60!) + explicit human plausibility credit!
        behRaw += 8;
        pushSignal(
          'plausible_external_ide', 'human', 'human', -18,
          `💻 Thời gian thoát tab hợp lý cho tự code IDE ngoài (${formatSecBrief(workOutsideSec)} / ${domNonWs} ký tự ≈ ${effectiveCps} ký tự/s)`,
          `Khoảng thời gian giữa lúc thoát ra và dán vào đủ lâu (≥ ngưỡng tự code ~${formatSecBrief(domMinPlausible)}), khớp với học sinh tự code trên Dev-C++/VS Code rồi dán nộp.`,
          `Ngoài tab: ${formatSecBrief(workOutsideSec)} · Ngưỡng tự code: ~${formatSecBrief(domMinPlausible)}`
        );
      } else {
        // Borderline zone (0.70..0.85 of minPlausibleSec)
        behRaw += 18;
        pushSignal(
          'borderline_external_paste', 'behavior', 'med', 18,
          `Dán code từ ngoài (${Math.round(extRatio * 100)}%, thoát ${formatSecBrief(workOutsideSec)} cho ${domLines} dòng)`,
          `Thời gian ở ngoài hơi nhanh so với độ dài bài (~${formatSecBrief(domMinPlausible)}), cần kết hợp xem văn phong mã nguồn.`,
          `Tốc độ quy đổi: ${effectiveCps} ký tự/s`
        );
      }
    } else if (largestPaste >= 140 && !uploaded) {
      // Partial external paste (< 40% of file)
      if (domAwaySec > 0 && domAwaySec <= 25 && domNonWs >= 140) {
        behRaw += 18;
        pushSignal('partial_fast_paste', 'behavior', 'med', 18, `Rời tab nhanh (${formatSecBrief(domAwaySec)}) rồi dán đoạn ${domNonWs} ký tự`, 'Dán nhanh một khối lệnh đáng kể ngay sau khi chuyển cửa sổ.', `Dán ngoài: ${telemetry.externalPasteChars} ký tự`);
      } else {
        behRaw += 8;
        pushSignal('partial_paste', 'behavior', 'low', 8, `Có dán đoạn code từ ngoài (${largestPaste} ký tự)`, 'Chỉ chiếm một phần nhỏ bài nộp.', `Tỷ lệ dán ngoài: ${Math.round(extRatio * 100)}%`);
      }
    }

    // Rapid full-file replacement cycle (WA -> paste error to AI -> replace whole file in <45s)
    if (fastFullReplace >= 1 && !externalIdePlausible) {
      const w = clamp(14 + (fastFullReplace - 1) * 6, 14, 24);
      behRaw += w;
      pushSignal(
        'fast_full_replace', 'behavior', 'high', w,
        `Dán đè thay thế gần toàn bộ bài ngay sau khi rời tab nhanh (${fastFullReplace} lần)`,
        'Hành vi thường thấy khi đưa bài lỗi sang AI sửa rồi copy-paste đè toàn bộ mã nguồn mới.',
        `Số lần rời tab→dán: ${blurThenPaste}`
      );
    }

    // Zero iteration on impossibly fast pasted code
    if (hasImpossibleSpeedProof && activeCodeLines.length >= 20 && runTests === 0 && editRatio < 0.03) {
      behRaw += 10;
      pushSignal('zero_iteration_paste', 'behavior', 'med', 10, 'Dán nhanh và nộp thẳng không chạy thử / gần như không sửa lỗi', '0 lượt chạy thử mẫu và tỷ lệ chỉnh sửa/xóa sau khi dán dưới 3%.', `Chạy thử: ${runTests} · Sửa/xóa: ${Math.round(editRatio * 100)}%`);
    }

    if (uploaded) {
      pushSignal('file_uploaded', 'behavior', 'low', 0, 'Nộp bằng cách tải tệp .cpp từ máy tính', 'Học sinh có thể code trên Dev-C++/VS Code cục bộ nên hệ thống chỉ đánh giá văn phong tĩnh của mã nguồn.', `${telemetry.uploadedFileChars} ký tự tải lên`);
    }

    // Verified direct manual typing inside web editor
    let humanBehCredit = 0;
    if (typedRatio >= 0.65 && extRatio < 0.15 && activeSec >= 20 && !uploaded) {
      humanBehCredit += 30;
      pushSignal('verified_manual_typing', 'human', 'human', -30, `Xác nhận tự gõ tay trực tiếp (${Math.round(typedRatio * 100)}% mã nguồn trong ${formatSecBrief(activeSec)})`, 'Học sinh gõ từng ký tự trực tiếp trên trình soạn thảo với nhịp độ tự nhiên.', `${telemetry.keystrokeEvents} lượt gõ · ${telemetry.backspaceEvents} lần sửa/xóa`);
    } else if (typedRatio >= 0.45 && extRatio < 0.25 && activeSec >= 15 && !uploaded) {
      humanBehCredit += 14;
      pushSignal('partial_manual_typing', 'human', 'human', -14, `Phần lớn mã nguồn được gõ trực tiếp (${Math.round(typedRatio * 100)}%)`, 'Có quá trình gõ và chỉnh sửa trực tiếp trên IDE.', `${telemetry.keystrokeEvents} lượt gõ`);
    }
    if (editRatio >= 0.08 && telemetry.backspaceEvents >= 8 && extRatio < 0.35) humanBehCredit += 8;
    if (runTests >= 2 && extRatio < 0.4) humanBehCredit += 5;

    behaviorScore = uploaded
      ? null
      : Math.round(clamp(behRaw - humanBehCredit * 0.6, 0, 100));

    telemetrySummary = {
      totalElapsedSec: totalSec,
      activeEditSec: activeSec,
      totalAwaySec,
      lastAwayDurationSec: domAwaySec,
      minPlausibleSec: domMinPlausible,
      effectiveCps,
      timeRatio,
      externalIdePlausible,
      typedRatio,
      externalPasteRatio: extRatio,
      largestExternalPaste: largestPaste,
      externalPasteCount: Number(telemetry.externalPasteCount || 0),
      blurThenPasteCount: blurThenPaste,
      fastFullReplaceCount: fastFullReplace,
      tabBlurCount: tabBlurs,
      editRatio,
      runTestCount: runTests,
      uploadedFile: uploaded,
      snippetChars: Number(telemetry.snippetChars || 0),
      pasteTimeline: Array.isArray(telemetry.pasteTimeline) ? telemetry.pasteTimeline.slice(-3) : [],
    };
  }

  // ---------------- G. OPTIONAL REFERENCE SIMILARITY ----------------
  let refSimilarity = 0;
  if (options.referenceCode) {
    refSimilarity = computeCodeSimilarity(code, options.referenceCode);
    if (refSimilarity >= 0.84 && activeCodeLines.length >= 16) {
      pushSignal('high_ref_similarity', 'idiom', 'high', 22, `Cấu trúc trùng khớp cao với code mẫu (${Math.round(refSimilarity * 100)}%)`, 'Chuỗi token cấu trúc gần giống hệt lời giải chuẩn.', `Jaccard 5-shingle: ${Math.round(refSimilarity * 100)}%`);
    }
  }

  // ---------------- H. CALIBRATED FUSION + MULTI-SIGNAL CROSS-VERIFICATION ----------------
  let finalScore = staticScore;
  let source = 'static_only';
  let confidence = activeCodeLines.length >= 20 ? 'medium' : 'low';
  let verificationNote = '';

  const positiveSignals = signals.filter(x => x.weight > 0);
  const distinctPositiveCategories = new Set(positiveSignals.map(x => x.category));
  const distinctStaticCategories = new Set(positiveSignals.filter(x => x.category !== 'behavior').map(x => x.category));

  if (behaviorScore !== null) {
    source = 'hybrid';
    confidence = 'high';
    const extRatio = telemetrySummary?.externalPasteRatio || 0;
    const typedRatio = telemetrySummary?.typedRatio || 0;

    if (typedRatio >= 0.65 && extRatio < 0.15 && (telemetrySummary?.activeEditSec || 0) >= 20) {
      // Strong proof student hand-typed in web editor -> heavy false-positive shield
      finalScore = Math.round(clamp(staticScore * 0.42 + behaviorScore * 0.20, 0, 52));
      verificationNote = 'Đã kiểm duyệt: xác nhận gõ tay trực tiếp trên IDE web → giảm nguy cơ báo nhầm.';
    } else if (externalIdePlausible) {
      // Student was away long enough to legitimately code in Dev-C++ / VS Code!
      // Trust static stylometry primarily, do NOT falsely flag natural HSG code!
      if (staticScore <= 30) {
        finalScore = Math.round(clamp(staticScore * 0.7 + 4, 0, 26));
        verificationNote = 'Đã kiểm duyệt: thời gian ở ngoài đủ để tự code Dev-C++/VS Code & văn phong tự nhiên → An toàn.';
      } else {
        // Away long enough, BUT code itself looks strongly AI-generated!
        finalScore = Math.round(clamp(staticScore * 0.88 + 4, 0, 92));
        verificationNote = 'Lưu ý: thời gian rời tab đủ lâu, nhưng văn phong mã nguồn mang nhiều đặc trưng AI — GV cần kiểm tra code.';
      }
    } else if (hasImpossibleSpeedProof && staticScore >= 38) {
      // DOUBLE PROOF: Physically impossible away-time paste + AI stylometry!
      finalScore = Math.round(clamp(0.46 * staticScore + 0.54 * behaviorScore + 14, 72, 99));
      verificationNote = 'Kiểm duyệt chéo đạt độ tin cậy cao: khớp đồng thời cả tốc độ dán bất khả thi lẫn văn phong AI.';
    } else if (hasImpossibleSpeedProof && staticScore < 38) {
      // Stripped comments / obfuscated rapid copy-paste -> still strongly flagged, slightly tempered below 90%
      finalScore = Math.round(clamp(behaviorScore * 0.78 + staticScore * 0.30, 58, 88));
      verificationNote = 'Phát hiện thời gian thoát tab quá ngắn so với độ dài code (nghi copy nguồn có sẵn / AI đã xóa chú thích).';
    } else {
      finalScore = Math.round(clamp(staticScore * 0.54 + behaviorScore * 0.46, 0, 96));
    }
  } else {
    if (refSimilarity >= 0.84 && activeCodeLines.length >= 16) {
      finalScore = Math.round(clamp(staticScore + 18, 0, 96));
    }
    if (distinctStaticCategories.size >= 2 && staticScore >= 60) confidence = 'high';
  }

  // CROSS-VERIFICATION GUARDRAIL: prevent >= 70% high-risk flags from a single weak isolated signal!
  if (finalScore >= 70 && distinctPositiveCategories.size < 2 && !hasImpossibleSpeedProof) {
    finalScore = Math.min(finalScore, 62);
    confidence = 'medium';
    verificationNote = verificationNote || 'Kiểm duyệt chéo: mới chỉ có 1 nhóm tín hiệu đơn lẻ → giữ mức trung bình để tránh báo oan.';
  }

  // Short-code protection: tiny beginner problems (<= 11 active lines) capped unless strong double proof
  if (activeCodeLines.length <= 11 && !(hasImpossibleSpeedProof && distinctStaticCategories.size >= 1)) {
    finalScore = Math.min(finalScore, 48);
  }

  signals.sort((a, b) => b.weight - a.weight);

  const risk = getAiRiskMeta(finalScore);
  const topPositive = signals.filter(x => x.weight > 0).slice(0, 3);
  const topReasons = topPositive.length
    ? topPositive.map(x => x.label).join(' · ')
    : (externalIdePlausible
        ? 'Thời gian rời tab hợp lý (Dev-C++/VS Code ngoài) & phong cách tự nhiên'
        : signals.some(x => x.weight < 0)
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
    verificationNote,
    summary,
    topReasons: topReasons.slice(0, 280),
    signals: signals.slice(0, 10),
    telemetrySummary,
    codeFingerprint: computeCodeFingerprint(code),
    metrics: {
      totalLines: lines.length,
      nonEmptyLines: nonEmptyLines.length,
      activeCodeLines: activeCodeLines.length,
      nonWsChars: finalNonWs,
      commentLines: commentLinesCount,
      commentRatio: Number(commentRatio.toFixed(3)),
      avgIdentLen: Number(avgIdentLen.toFixed(2)),
      verboseIdentCount: verboseIdents.length,
      explicitStdCount: explicitStdMatches.length,
      refSimilarity,
    },
  };
}
