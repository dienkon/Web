// ============================================================================
//  HSG·OJ — Fair Multi-Layer Anti-AI Detection Engine v3.0 (C++17)
//  - NEVER blocks student submissions; silently computes an accurate AI
//    probability (0–100%) + explainable breakdown for Admins ONLY.
//  - Key v3.0 Accuracy & Anti-False-Positive Upgrades:
//      1. Cumulative Away-Window Physics: uses MAX(lastAway, recent20mAway)
//         so a student coding 10 min in Dev-C++, coming back to read the
//         statement, then alt-tabbing 3s to Ctrl+C & Ctrl+V is NEVER falsely
//         accused of "coding in 3 seconds"!
//      2. Rolling Internal-Clipboard Ring Buffer + Whitespace-Normalized
//         Matching + Snapshot/Draft Awareness: copying/moving/pasting your own
//         code, formatting (Clang/AStyle), Undo/Redo, IME input, snippets, or
//         templates are NEVER misclassified as external AI paste!
//      3. Fair Offline-IDE Protection: pasting natural Vietnamese HSG code
//         written offline (from PDF / Dev-C++ / VS Code) without strong LLM
//         stylometry stays Clean/Low (<= 26%) instead of firing false reds.
//      4. Calibrated C++17 Static Stylometry: removed noisy false-positive
//         traps (ios_base::sync_with_stdio + cin.tie(NULL), auto-formatter
//         spacing uniformity, standalone void solve() / if (n == 0)).
//      5. Admin / Teacher Zero-Flag Exemption: Admin submissions & Admin-cleared
//         reviews cleanly report 0% AI ("Đã duyệt sạch / Admin").
//      6. Normalized AST-Token Structural Fingerprinting (Clone Detection).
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
  /^\s*#define\s+(?:ll|pb|fi|se|mp|pii|pll|all|sz|FOR|FORD|REP|el|endl|int|f0|f1)\b/m,
  /^\s*(?:typedef\s+long\s+long\s+ll|using\s+ll\s*=\s*long\s+long)\s*;/m,
  /^\s*(?:const\s+(?:int|long\s+long|ll)|int)\s+(?:maxn|maxN|MAXN|NMAX|oo|INF|MOD)\s*=\s*/m,
  /\bfreopen\s*\(\s*"[^"]+\.(?:INP|OUT)"\s*,\s*"[rw]"\s*,\s*std(?:in|out)\s*\)/i,
  /\b(?:kq|dem|tong|gtln|gtnn|luu|nhap|xuat|kt|ktra|snt|ucln|bcnn|dapan|mang|day|tinh|xuli|xuly)\b/i,
  /^\s*\/\/\s*(?:cout|cerr|printf|for|if|while|freopen)\b/m,
];

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function normalizeForInternalMatch(str) {
  return String(str || '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim();
}

export function formatSecBrief(secRaw) {
  const s = Math.max(0, Math.round(Number(secRaw) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r > 0 ? `${m}p${String(r).padStart(2, '0')}s` : `${m} phút`;
}

// Minimum plausible time (seconds) for a strong HSG student to write & test a C++ block
export function estimateMinPlausibleCodingSec(nonWsCodeChars, nonEmptyLines) {
  const chars = Math.max(0, Number(nonWsCodeChars) || 0);
  const lines = Math.max(0, Number(nonEmptyLines) || 0);
  if (chars < 50) return 10;
  // Strong human CP coder averages ~4.5–5.5 non-ws chars/sec + ~0.75s thinking per line
  return Math.max(15, Math.round(chars / 5.0 + lines * 0.75));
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

// Create a clean 0% AI audit record for Admin / Teacher submissions or manually zeroed reviews
export function createAdminExemptAiAudit(rawCode = '', reason = '👑 Bài nộp của Quản trị viên / Giáo viên (Miễn kiểm AI · 0%)') {
  const code = String(rawCode || '').replace(/\r\n?/g, '\n');
  const lines = code.split('\n');
  const nonEmptyLines = lines.filter(l => l.trim().length > 0);
  const clean = stripCppCommentsAndStrings(code);
  const activeCodeLines = clean.split('\n').filter(l => l.trim().length > 0);
  return {
    score: 0,
    riskLevel: 'clean',
    riskLabel: 'An toàn / Admin',
    staticScore: 0,
    behaviorScore: 0,
    confidence: 'high',
    source: 'hybrid',
    verificationNote: reason,
    summary: `🟢 0% (An toàn / Admin) — ${reason}`,
    topReasons: reason,
    reviewStatus: 'cleared',
    reviewNote: reason,
    signals: [{
      id: 'admin_exempt',
      category: 'human',
      severity: 'human',
      weight: 0,
      label: '👑 Miễn kiểm AI (Quản trị viên / Đã xác nhận sạch)',
      detail: reason,
      evidence: 'AI = 0%',
    }],
    telemetrySummary: null,
    codeFingerprint: computeCodeFingerprint(code),
    metrics: {
      totalLines: lines.length,
      nonEmptyLines: nonEmptyLines.length,
      activeCodeLines: activeCodeLines.length,
      nonWsChars: clean.replace(/\s+/g, '').length,
      commentLines: 0,
      commentRatio: 0,
      avgIdentLen: 0,
      verboseIdentCount: 0,
      explicitStdCount: 0,
      refSimilarity: 0,
    },
  };
}

// ============================================================================
//  LAYER 1: FAIR PRECISION BEHAVIOR & CUMULATIVE AWAY-WINDOW TRACKER v3.0
// ============================================================================
const SAFE_NON_PASTE_ORIGINS = new Set([
  'setValue', 'hsg-snippet', 'hsg-template', 'hsg-format', 'hsg-snapshot',
  'undo', 'redo', 'complete', 'autocomplete', '+move', 'drag',
]);

export function createEditorBehaviorTracker(probCode, initialCode = '') {
  const now = Date.now();
  const s = {
    probCode: String(probCode || ''),
    openedAt: now,
    firstEditAt: 0,
    lastEditAt: 0,
    // Deduplicated blur/focus away-time tracker with episode history (last 20 min!)
    isAway: false,
    awayStartTs: 0,
    lastReturnTs: now,
    lastAwayDurationSec: 0,
    lastAwayUsedByPaste: false,
    totalAwaySec: 0,
    awayEpisodesCount: 0,
    awayEpisodes: [], // { startTs, endTs, durSec }
    // Editing stats
    initialLen: String(initialCode || '').length,
    initialNorm: normalizeForInternalMatch(initialCode),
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
    // Rolling ring buffer of internal copies & recently owned blocks (prevents false paste flags!)
    internalClipboardRing: [],
    lastKnownDocText: String(initialCode || ''),
    pasteTimeline: [],
    activeIntervalsMs: 0,
    _lastActivityTick: 0,
  };

  const pushInternalClip = (text) => {
    const norm = normalizeForInternalMatch(text);
    if (!norm || norm.length < 4) return;
    s.internalClipboardRing = [norm, ...s.internalClipboardRing.filter(x => x !== norm)].slice(0, 10);
  };

  const isOwnedOrInternalText = (insertedText) => {
    const norm = normalizeForInternalMatch(insertedText);
    if (!norm || norm.length < 18) return true; // tiny pastes (variable name / sample number) are always benign
    // 1. Matches any item in our internal copy/cut ring buffer (exact or substring >= 80%)
    for (const clip of s.internalClipboardRing) {
      if (clip === norm) return true;
      if (clip.length >= 25 && (clip.includes(norm) || (norm.includes(clip) && clip.length / norm.length >= 0.78))) {
        return true;
      }
    }
    // 2. Matches starter/initial code already in the editor
    if (s.initialNorm && s.initialNorm.includes(norm)) return true;
    // 3. Substantial line overlap with code that was ALREADY in the editor before this paste
    //    (e.g. student copied their own code to Dev-C++ to debug, fixed 1 line, and pasted back!)
    const prevLines = new Set(
      String(s.lastKnownDocText || '')
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length >= 8 && !l.startsWith('#include') && !l.startsWith('using namespace'))
    );
    if (prevLines.size >= 4) {
      const insLines = String(insertedText || '')
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length >= 8 && !l.startsWith('#include') && !l.startsWith('using namespace'));
      if (insLines.length >= 4) {
        let overlap = 0;
        for (const ln of insLines) if (prevLines.has(ln)) overlap++;
        if (overlap / insLines.length >= 0.65) return true;
      }
    }
    return false;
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
    // Ignore micro-blurs < 1.5s (browser UI chrome, notification toast, IME popup, alert dialog!)
    s.isAway = false;
    const startTs = s.awayStartTs;
    s.awayStartTs = 0;
    if (rawMs < 1500) return;
    const durSec = Math.max(2, Math.round(rawMs / 1000));
    s.lastReturnTs = ts;
    s.lastAwayDurationSec = durSec;
    s.lastAwayUsedByPaste = false;
    s.totalAwaySec += durSec;
    s.awayEpisodesCount++;
    s.awayEpisodes.push({ startTs, endTs: ts, durSec });
    if (s.awayEpisodes.length > 24) s.awayEpisodes.shift();
  };

  // Sum of away episodes in the last 25 minutes + longest single episode in that window
  const getRecentAwayStats = (ts) => {
    const windowStart = ts - 25 * 60 * 1000;
    let sumSec = 0;
    let maxSec = 0;
    for (const ep of s.awayEpisodes) {
      if (ep.endTs >= windowStart) {
        sumSec += ep.durSec;
        if (ep.durSec > maxSec) maxSec = ep.durSec;
      }
    }
    return { sumSec, maxSec };
  };

  return {
    markInternalCopy(text) {
      pushInternalClip(text);
    },

    markSnippetInserted(text) {
      s.snippetChars += String(text || '').length;
      pushInternalClip(text);
      bumpActivity(Date.now());
    },

    markTemplateReset(text = '') {
      s.templateResetCount++;
      if (text) {
        s.initialNorm = normalizeForInternalMatch(text);
        s.lastKnownDocText = String(text);
      }
    },

    markFileUploaded(text) {
      s.uploadedFile = true;
      s.uploadedFileChars = String(text || '').length;
      s.lastKnownDocText = String(text || '');
      pushInternalClip(text);
      bumpActivity(Date.now());
    },

    markRunTest() {
      s.runTestCount++;
    },

    markBlur() {
      const ts = Date.now();
      if (s.isAway) return;
      s.isAway = true;
      s.awayStartTs = ts;
      s.tabBlurCount++;
    },

    markFocus() {
      closeAwayIfOpen(Date.now());
    },

    getActiveSolveSec() {
      const ts = Date.now();
      const elapsed = Math.max(0, Math.round((ts - s.openedAt) / 1000));
      const active = Math.round(s.activeIntervalsMs / 1000);
      return Math.max(active, Math.min(elapsed, active + s.totalAwaySec));
    },

    onCodeMirrorChange(changeObj, currentDocLen = 0, fullDocText = '') {
      if (!changeObj) return;
      const origin = String(changeObj.origin || '');
      if (SAFE_NON_PASTE_ORIGINS.has(origin)) {
        if (fullDocText) s.lastKnownDocText = String(fullDocText);
        return;
      }

      const ts = Date.now();
      if (s.isAway) closeAwayIfOpen(ts);

      const insertedText = Array.isArray(changeObj.text) ? changeObj.text.join('\n') : '';
      const removedText = Array.isArray(changeObj.removed) ? changeObj.removed.join('\n') : '';
      const insLen = insertedText.length;
      const remLen = removedText.length;

      bumpActivity(ts);

      const recordExternalPaste = (textStr, rawLen) => {
        if (isOwnedOrInternalText(textStr)) {
          s.internalPasteChars += rawLen;
          return;
        }

        s.externalPasteChars += rawLen;
        if (rawLen >= 40) s.externalPasteCount++;
        if (rawLen > s.largestExternalPaste) s.largestExternalPaste = rawLen;

        const { nonWsChars, nonEmptyLines } = measureNonWsCode(textStr);
        if (nonWsChars > s.largestExternalNonWs) s.largestExternalNonWs = nonWsChars;

        const sinceReturnSec = Math.max(0, Math.round((ts - s.lastReturnTs) / 1000));
        const linkedToRecentReturn = s.awayEpisodesCount > 0 && sinceReturnSec <= 60;
        const recentAway = getRecentAwayStats(ts);
        // CRITICAL v3 FIX: Use cumulative away time in recent coding window, NOT just a 3s alt-tab to press Ctrl+C!
        const singleAwaySec = linkedToRecentReturn ? s.lastAwayDurationSec : 0;
        const effectiveAwaySec = Math.max(singleAwaySec, recentAway.sumSec);

        const sinceOpenSec = Math.max(1, Math.round((ts - s.openedAt) / 1000));
        const minPlausibleSec = estimateMinPlausibleCodingSec(nonWsChars, nonEmptyLines);
        const prevDocLen = Math.max(0, Number(currentDocLen || 0) - rawLen + remLen);
        const isFullReplace = rawLen >= 220 && (remLen >= Math.max(160, prevDocLen * 0.65) || prevDocLen <= 260);

        if (rawLen >= 100 && linkedToRecentReturn) {
          s.blurThenPasteCount++;
          // Only count fast full-replace if BOTH single away AND cumulative away are genuinely tiny!
          if (isFullReplace && effectiveAwaySec > 0 && effectiveAwaySec < Math.min(45, minPlausibleSec * 0.42)) {
            s.fastFullReplaceCount++;
          }
        }

        if (rawLen >= 80) {
          const effSec = Math.max(effectiveAwaySec, sinceOpenSec);
          const cps = Number((nonWsChars / Math.max(1, effSec)).toFixed(1));
          s.pasteTimeline.push({
            len: rawLen,
            nonWs: nonWsChars,
            lines: nonEmptyLines,
            awaySec: effectiveAwaySec,
            lastSingleAwaySec: singleAwaySec,
            cumAwaySec: s.totalAwaySec,
            sinceOpenSec,
            sinceReturnSec,
            minPlausibleSec,
            cps,
            isFullReplace,
            ts,
          });
          if (s.pasteTimeline.length > 6) {
            s.pasteTimeline.sort((a, b) => b.nonWs - a.nonWs);
            s.pasteTimeline.length = 6;
            s.pasteTimeline.sort((a, b) => a.ts - b.ts);
          }
        }
      };

      if (origin === 'paste') {
        recordExternalPaste(insertedText, insLen);
      } else if (origin === '+delete' || (remLen > 0 && insLen === 0)) {
        s.deletedChars += remLen;
        s.backspaceEvents++;
      } else if (insLen > 0) {
        const lineBreaks = (insertedText.match(/\n/g) || []).length;
        // IME commits, mobile autocomplete, and CodeMirror auto-indent never insert >= 120 chars + >= 4 lines at once
        if (origin === '+input' && insLen >= 120 && lineBreaks >= 4) {
          recordExternalPaste(insertedText, insLen);
        } else {
          s.typedChars += Math.min(insLen, 24);
          s.keystrokeEvents++;
        }
      }
      if (remLen > 0 && origin !== '+delete') s.deletedChars += remLen;
      if (fullDocText) s.lastKnownDocText = String(fullDocText);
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
      const effectiveAddedLen = Math.max(40, codeLen - Math.min(220, s.initialLen) - s.snippetChars - s.internalPasteChars);
      const externalPasteRatio = clamp(s.externalPasteChars / Math.max(1, codeLen - s.snippetChars), 0, 1);
      const typedRatio = clamp((s.typedChars + s.internalPasteChars * 0.5) / effectiveAddedLen, 0, 1);
      const editRatio = clamp(s.deletedChars / Math.max(1, s.typedChars + s.externalPasteChars), 0, 1);

      const dominantPaste = s.pasteTimeline.length
        ? s.pasteTimeline.reduce((best, cur) => (cur.nonWs > best.nonWs ? cur : best), s.pasteTimeline[0])
        : null;

      return {
        probCode: s.probCode,
        totalElapsedSec,
        activeEditSec,
        totalAwaySec: s.totalAwaySec,
        awayEpisodesCount: s.awayEpisodesCount,
        lastAwayDurationSec: Math.max(s.lastAwayDurationSec, getRecentAwayStats(ts).sumSec),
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
//  LAYER 2: CALIBRATED STATIC STYLOMETRY + FAIR FUSION ENGINE v3.0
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
  // Admin / Teacher auto-exemption: always clean 0% AI!
  if (options.isAdmin === true) {
    return createAdminExemptAiAudit(rawCode, options.exemptReason || '👑 Bài nộp của Quản trị viên / Giáo viên (Miễn kiểm AI · 0%)');
  }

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

  // ---------------- A. COMMENT STYLOMETRY (High-Precision LLM Patterns) ----------------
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
    if (body.length >= 28 && /^[A-ZÀ-Ỹ]/.test(body) && /\s/.test(body)) fullSentenceComments++;
  }
  for (const b of blockComments) {
    if (/\/\*\*|\bTime Complexity\b|\bSpace Complexity\b|\bĐộ phức tạp\b|\b@param\b|\b@return\b/i.test(b)) {
      enAiCommentHits.push(b.slice(0, 90).replace(/\s+/g, ' '));
    }
  }

  let staticRaw = 0;

  if (enAiCommentHits.length >= 2) {
    const w = clamp(22 + enAiCommentHits.length * 7, 26, 46);
    staticRaw += w;
    pushSignal(
      'en_ai_comments', 'comment', 'high', w,
      `Chú thích kiểu giáo trình tiếng Anh (${enAiCommentHits.length} dòng)`,
      'Chuỗi chú thích tiếng Anh chuẩn LLM (Time complexity, Base case, Fast I/O, Read input...).',
      enAiCommentHits.slice(0, 2).join(' | ')
    );
  } else if (enAiCommentHits.length === 1 && fullSentenceComments >= 2) {
    staticRaw += 12;
    pushSignal('en_ai_comment_1', 'comment', 'med', 12, 'Có chú thích tiếng Anh chuẩn mẫu AI', 'Xuất hiện cụm chú thích quen thuộc trong output của ChatGPT/Gemini/Claude.', enAiCommentHits[0]);
  }

  if (viAiCommentHits.length >= 2) {
    const w = clamp(20 + viAiCommentHits.length * 6, 24, 42);
    staticRaw += w;
    pushSignal(
      'vi_ai_comments', 'comment', 'high', w,
      `Chú thích giải thích từng bước kiểu AI tiếng Việt (${viAiCommentHits.length} dòng)`,
      'Cấu trúc chú thích kiểu "Đọc dữ liệu đầu vào", "Khởi tạo...", "Trường hợp cơ sở", "In kết quả" xuất hiện lặp lại đặc trưng của LLM.',
      viAiCommentHits.slice(0, 2).join(' | ')
    );
  } else if (viAiCommentHits.length === 1 && fullSentenceComments >= 3) {
    staticRaw += 12;
    pushSignal('vi_ai_comment_1', 'comment', 'med', 12, 'Có chú thích giải thích văn phong AI tiếng Việt', 'Kết hợp nhiều câu chú thích viết hoa đầy đủ giải thích từng đoạn code.', viAiCommentHits[0]);
  }

  if (numberedStepComments >= 2) {
    const w = clamp(14 + numberedStepComments * 4, 16, 26);
    staticRaw += w;
    pushSignal(
      'numbered_step_comments', 'comment', 'high', w,
      `Chia bước đánh số trong comment (${numberedStepComments} bước)`,
      'AI thường chia lời giải thành // 1. ..., // 2. ..., // Bước 1: ...',
      lineComments.filter(c => /^\/\/\s*(?:\d+[\.\)]\s+|step\s*\d+|bước\s*\d+)/i.test(c.text)).slice(0, 2).map(c => c.text).join(' | ')
    );
  }

  if (fullSentenceComments >= 4 && commentRatio >= 0.16) {
    const w = clamp(10 + Math.round(commentRatio * 36), 12, 22);
    staticRaw += w;
    pushSignal(
      'high_comment_density', 'comment', 'med', w,
      `Mật độ chú thích câu đầy đủ cao (${Math.round(commentRatio * 100)}% số dòng)`,
      `Có ${fullSentenceComments} câu chú thích dài giải thích từng khối lệnh.`,
      lineComments.filter(c => c.text.length >= 28).slice(0, 2).map(c => c.text).join(' | ')
    );
  }

  if (emojiInComments >= 1) {
    staticRaw += 16;
    pushSignal('emoji_comments', 'comment', 'med', 16, 'Chứa biểu tượng cảm xúc (Emoji) trong chú thích C++', 'LLM thường chèn ✅/⚡/🚀 vào comment, hiếm khi tự gõ C++.', lineComments.find(c => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(c.text))?.text || '');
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
    x => x.length >= 14 || /^[a-z]+(?:[A-Z][a-z0-9]+){2,}$/.test(x) || /^[a-z]+(?:_[a-z0-9]+){2,}$/.test(x)
  );
  const descriptiveCamel = uniqueIdents.filter(x => /^[a-z]{3,}[A-Z][a-zA-Z0-9]{2,}$/.test(x));

  if (verboseIdents.length >= 3 || (avgIdentLen >= 8.8 && nonSingleIdents.length >= 6)) {
    const w = clamp(14 + verboseIdents.length * 4 + (avgIdentLen >= 9.5 ? 6 : 0), 16, 30);
    staticRaw += w;
    pushSignal(
      'verbose_identifiers', 'naming', 'high', w,
      `Đặt tên biến/hàm dài chuẩn enterprise (${verboseIdents.length} tên dài, TB ${avgIdentLen.toFixed(1)} ký tự)`,
      'Code HSG thường dùng biến ngắn gọn (n, m, a, dp, ans, res); AI thường sinh tên biến mô tả dài kiểu camelCase/snake_case.',
      verboseIdents.slice(0, 5).join(', ')
    );
  } else if (descriptiveCamel.length >= 4 && avgIdentLen >= 6.8) {
    staticRaw += 10;
    pushSignal('camel_naming_pattern', 'naming', 'med', 10, `Nhiều tên biến tiếng Anh camelCase đồng nhất (${descriptiveCamel.length} biến)`, 'Phong cách đặt tên biến tiếng Anh mô tả rất đều đặn.', descriptiveCamel.slice(0, 5).join(', '));
  }

  // ---------------- C. HEADERS, EXPLICIT std:: & SPECIFIC LLM IDIOMS ----------------
  const includes = code.match(/^\s*#include\s*<[^>]+>/gm) || [];
  const hasBitsHeader = includes.some(x => x.includes('bits/stdc++.h'));
  const explicitStdMatches = codeNoComments.match(/\bstd::(?:cin|cout|vector|string|max|min|sort|pair|map|set|unordered_map|queue|deque|stack|priority_queue|endl|numeric_limits|accumulate|abs|swap|lower_bound|upper_bound)\b/g) || [];
  const hasUsingStd = /\busing\s+namespace\s+std\s*;/.test(codeNoComments);

  if (!hasBitsHeader && includes.length >= 3 && explicitStdMatches.length >= 5) {
    staticRaw += 18;
    pushSignal(
      'modular_headers_std', 'style', 'high', 18,
      `Tách riêng ${includes.length} thư viện chuẩn + viết std:: tường minh (${explicitStdMatches.length} lần)`,
      'Bỏ <bits/stdc++.h> & using namespace std; để viết nhiều #include rời kèm std:: xuyên suốt — đặc trưng mạnh của LLM.',
      includes.slice(0, 4).map(x => x.trim()).join(' ')
    );
  } else if (!hasUsingStd && explicitStdMatches.length >= 6) {
    staticRaw += 14;
    pushSignal('explicit_std_everywhere', 'style', 'med', 14, `Dùng tiền tố std:: tường minh (${explicitStdMatches.length} lần)`, 'Bỏ using namespace std; và viết std:: tường minh xuyên suốt toàn bài.', explicitStdMatches.slice(0, 5).join(', '));
  }

  // High-specificity LLM idioms only (removed ios_base/cin.tie(NULL) to eliminate VN HSG false positives!)
  const llmIdiomHits = [];
  if (/\b(?:std::)?numeric_limits\s*</.test(codeNoComments)) llmIdiomHits.push('numeric_limits<>');
  if (/\bstatic_cast\s*<\s*(?:long\s+long|int|double)\s*>/.test(codeNoComments)) llmIdiomHits.push('static_cast<>');
  if (/\b(?:std::)?accumulate\s*\(/.test(codeNoComments)) llmIdiomHits.push('std::accumulate');
  if (/\b(?:std::)?iota\s*\(/.test(codeNoComments)) llmIdiomHits.push('std::iota');
  if (/\bconstexpr\s+(?:long\s+long|int)\s+[A-Z_]{5,}\b/.test(codeNoComments)) llmIdiomHits.push('constexpr CONST');
  if (/\bif\s*\(\s*!\s*\(\s*(?:std::)?cin\s*>>/.test(codeNoComments)) llmIdiomHits.push('if (!(cin >> ...))');

  if (llmIdiomHits.length >= 2) {
    const w = clamp(12 + llmIdiomHits.length * 5, 16, 26);
    staticRaw += w;
    pushSignal('llm_cpp_idioms', 'idiom', 'high', w, `Xuất hiện ${llmIdiomHits.length} mẫu cú pháp C++ đặc trưng của LLM`, 'Các cụm như numeric_limits<>, static_cast<>, std::accumulate, if (!(cin >> n)) xuất hiện rất thường xuyên trong code sinh bởi AI.', llmIdiomHits.join(', '));
  } else if (llmIdiomHits.length === 1 && activeCodeLines.length >= 20 && (commentLinesCount >= 2 || explicitStdMatches.length >= 3)) {
    staticRaw += 6;
    pushSignal('llm_cpp_idiom_1', 'idiom', 'low', 6, `Có mẫu cú pháp hay gặp ở LLM (${llmIdiomHits[0]})`, 'Tín hiệu phụ — chỉ đáng chú ý khi đi kèm các dấu hiệu khác.', llmIdiomHits[0]);
  }

  // ---------------- D. HUMAN HSG AUTHENTICITY MITIGATORS ----------------
  let humanCredit = 0;
  const humanHits = [];
  for (const re of HUMAN_HSG_IDIOM_PATTERNS) {
    const m = code.match(re);
    if (m) humanHits.push(m[0].trim().slice(0, 36));
  }
  if (humanHits.length >= 2) {
    const hc = Math.min(24, humanHits.length * 7);
    humanCredit += hc;
    pushSignal('human_hsg_idioms', 'human', 'human', -hc, `Có thói quen lập trình HSG Việt Nam tự nhiên (${humanHits.length} đặc trưng)`, 'Macro #define/typedef/freopen/biến tiếng Việt hoặc dòng debug — dấu hiệu học sinh tự code.', humanHits.slice(0, 3).join(' · '));
  } else if (humanHits.length === 1) {
    humanCredit += 8;
  }

  const spacedOps = (codeNoComments.match(/[A-Za-z0-9_)\]] (?:==|!=|<=|>=|\+=|-=|=|\+|-|\*) [A-Za-z0-9_(\[]/g) || []).length;
  const tightOps = (codeNoComments.match(/[A-Za-z0-9_)\]][=+\-*][A-Za-z0-9_(\[]/g) || []).length;
  const totalOps = spacedOps + tightOps;
  const opUniformity = totalOps >= 8 ? spacedOps / totalOps : 0;
  if (totalOps >= 8 && opUniformity < 0.72) {
    humanCredit += 10;
    pushSignal('natural_spacing_variance', 'human', 'human', -10, 'Biến thiên khoảng trắng tự nhiên khi gõ tay', 'Cách đặt khoảng trắng quanh toán tử linh hoạt không đồng phục kiểu máy.', `${Math.round(opUniformity * 100)}% toán tử có cách`);
  }

  let shortDamping = 1.0;
  if (activeCodeLines.length <= 9) shortDamping = 0.40;
  else if (activeCodeLines.length <= 14) shortDamping = 0.68;
  else if (activeCodeLines.length <= 19) shortDamping = 0.86;

  const staticScore = Math.round(clamp((staticRaw - humanCredit * 0.85) * shortDamping, 0, 96));

  // ---------------- E. LAYER 1: FAIR CUMULATIVE AWAY-TIME BEHAVIOR SCORING ----------------
  let behaviorScore = null;
  let telemetrySummary = null;
  let externalIdePlausible = false;
  let hasStrongFastPasteProof = false;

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

    const domNonWs = dom ? Number(dom.nonWs || 0) : Math.round(largestPaste * 0.68);
    const domLines = dom ? Number(dom.lines || 0) : Math.max(1, Math.round(activeCodeLines.length * extRatio));
    // Always consider BOTH totalAwaySec & dom.awaySec so a quick Ctrl+C alt-tab NEVER erases prior IDE coding time!
    const domAwaySec = Math.max(
      dom ? Number(dom.awaySec || 0) : 0,
      Number(telemetry.lastAwayDurationSec || 0),
      totalAwaySec
    );
    const domSinceOpen = dom ? Number(dom.sinceOpenSec || totalSec) : totalSec;
    const domMinPlausible = dom
      ? Number(dom.minPlausibleSec || estimateMinPlausibleCodingSec(domNonWs, domLines))
      : estimateMinPlausibleCodingSec(domNonWs, domLines);

    // Total window available before pasting (fair to offline Dev-C++ coders!)
    const workOutsideSec = Math.max(domAwaySec, domSinceOpen);
    const effectiveCps = domNonWs > 0 ? Number((domNonWs / Math.max(1, workOutsideSec)).toFixed(1)) : 0;
    const timeRatio = domMinPlausible > 0 ? Number((workOutsideSec / domMinPlausible).toFixed(2)) : 1;

    if (extRatio >= 0.45 && domNonWs >= 160 && !uploaded) {
      if (domAwaySec > 0 && domAwaySec < domMinPlausible * 0.30 && totalSec < domMinPlausible * 0.50 && effectiveCps >= 13.5 && domLines >= 12) {
        // Truly rapid tab-away -> paste with short total session AND short cumulative away time
        hasStrongFastPasteProof = true;
        const w = clamp(44 + Math.round(Math.min(24, effectiveCps * 0.65)), 44, 68);
        behRaw += w;
        pushSignal(
          'impossible_away_paste', 'behavior', 'high', w,
          `Rời tab ngắn (${formatSecBrief(domAwaySec)}) → dán ${domNonWs} ký tự mã (${domLines} dòng)`,
          `Tổng thời gian ở ngoài & mở đề (${formatSecBrief(workOutsideSec)}) ngắn hơn nhiều so với ngưỡng tự code ~${formatSecBrief(domMinPlausible)}.`,
          `Tổng rời tab: ${formatSecBrief(domAwaySec)} · Ngưỡng tự code: ~${formatSecBrief(domMinPlausible)} · Dán: ${Math.round(extRatio * 100)}%`
        );
      } else if (domAwaySec >= domMinPlausible * 0.72 || totalSec >= domMinPlausible * 0.90) {
        // FAIRNESS RULE: Student spent enough time outside/thinking to legitimately code in Dev-C++ / VS Code!
        externalIdePlausible = true;
        behRaw += 4;
        pushSignal(
          'plausible_external_ide', 'human', 'human', -20,
          `💻 Thời gian làm hợp lý cho tự code IDE ngoài (${formatSecBrief(workOutsideSec)} / ${domNonWs} ký tự)`,
          `Tổng thời gian làm bài & rời tab khớp hoàn toàn với việc học sinh tự code trên Dev-C++/VS Code rồi dán nộp.`,
          `Thời gian tích lũy: ${formatSecBrief(workOutsideSec)} · Ngưỡng tự code: ~${formatSecBrief(domMinPlausible)}`
        );
      } else if (domAwaySec === 0) {
        // Opened problem & pasted code immediately without switching away -> likely coded offline from PDF/Dev-C++!
        externalIdePlausible = true;
        behRaw += 6;
        pushSignal(
          'prewritten_paste_check', 'behavior', 'low', 6,
          `Dán mã nguồn có sẵn ngay khi mở đề (${domLines} dòng · không chuyển tab)`,
          'Học sinh có thể đã code sẵn trên Dev-C++/VS Code từ đề PDF trước khi mở trang nộp — hệ thống ưu tiên đánh giá văn phong mã nguồn.',
          `Dán: ${Math.round(extRatio * 100)}% · Mở trang: ${formatSecBrief(domSinceOpen)}`
        );
      } else {
        // Borderline zone
        behRaw += 18;
        pushSignal(
          'borderline_external_paste', 'behavior', 'med', 18,
          `Dán code từ ngoài (${Math.round(extRatio * 100)}%, rời tab ${formatSecBrief(domAwaySec)} cho ${domLines} dòng)`,
          'Cần đối chiếu cùng văn phong mã nguồn trước khi kết luận.',
          `Tốc độ quy đổi: ${effectiveCps} ký tự/s`
        );
      }
    } else if (largestPaste >= 180 && !uploaded) {
      behRaw += 6;
      pushSignal('partial_paste', 'behavior', 'low', 6, `Có dán đoạn code từ ngoài (${largestPaste} ký tự)`, 'Chỉ chiếm một phần nhỏ bài nộp.', `Tỷ lệ dán ngoài: ${Math.round(extRatio * 100)}%`);
    }

    if (fastFullReplace >= 2 && !externalIdePlausible) {
      const w = clamp(14 + (fastFullReplace - 1) * 5, 14, 24);
      behRaw += w;
      pushSignal(
        'fast_full_replace', 'behavior', 'high', w,
        `Dán đè thay thế toàn bộ bài liên tục sau khi rời tab nhanh (${fastFullReplace} lần)`,
        'Hành vi thường gặp khi gửi bài lỗi cho AI sửa rồi dán đè toàn bộ mã nguồn mới nhiều lần liên tiếp.',
        `Số lần rời tab→dán: ${blurThenPaste}`
      );
    }

    if (uploaded) {
      pushSignal('file_uploaded', 'behavior', 'low', 0, 'Nộp bằng cách tải tệp .cpp từ máy tính', 'Học sinh code trên Dev-C++/VS Code cục bộ nên hệ thống chỉ đánh giá văn phong tĩnh.', `${telemetry.uploadedFileChars} ký tự tải lên`);
    }

    let humanBehCredit = 0;
    if (typedRatio >= 0.55 && extRatio < 0.20 && activeSec >= 18 && !uploaded) {
      humanBehCredit += 34;
      pushSignal('verified_manual_typing', 'human', 'human', -34, `Xác nhận tự gõ tay trực tiếp (${Math.round(typedRatio * 100)}% mã nguồn trong ${formatSecBrief(activeSec)})`, 'Học sinh gõ từng ký tự trực tiếp trên IDE web với nhịp độ tự nhiên.', `${telemetry.keystrokeEvents} lượt gõ · ${telemetry.backspaceEvents} lần sửa/xóa`);
    } else if (typedRatio >= 0.35 && extRatio < 0.30 && activeSec >= 12 && !uploaded) {
      humanBehCredit += 16;
      pushSignal('partial_manual_typing', 'human', 'human', -16, `Phần lớn mã nguồn được gõ/chỉnh sửa trực tiếp (${Math.round(typedRatio * 100)}%)`, 'Có quá trình gõ và chỉnh sửa trực tiếp trên IDE.', `${telemetry.keystrokeEvents} lượt gõ`);
    }
    if (editRatio >= 0.06 && telemetry.backspaceEvents >= 6 && extRatio < 0.45) humanBehCredit += 10;
    if (runTests >= 2 && extRatio < 0.50) humanBehCredit += 6;

    behaviorScore = uploaded
      ? null
      : Math.round(clamp(behRaw - humanBehCredit * 0.65, 0, 100));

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

  // ---------------- F. OPTIONAL REFERENCE SIMILARITY ----------------
  let refSimilarity = 0;
  if (options.referenceCode) {
    refSimilarity = computeCodeSimilarity(code, options.referenceCode);
    if (refSimilarity >= 0.88 && activeCodeLines.length >= 18) {
      pushSignal('high_ref_similarity', 'idiom', 'high', 20, `Cấu trúc trùng khớp rất cao với code mẫu (${Math.round(refSimilarity * 100)}%)`, 'Chuỗi token cấu trúc gần giống hệt lời giải chuẩn.', `Jaccard 5-shingle: ${Math.round(refSimilarity * 100)}%`);
    }
  }

  // ---------------- G. FAIR CALIBRATED FUSION + ANTI-FALSE-POSITIVE GUARDRAILS ----------------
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

    if (typedRatio >= 0.55 && extRatio < 0.20 && (telemetrySummary?.activeEditSec || 0) >= 18) {
      // Hand-typed in web editor -> strong false-positive shield
      finalScore = Math.round(clamp(staticScore * 0.38 + behaviorScore * 0.15, 0, 44));
      verificationNote = 'Đã kiểm duyệt: xác nhận gõ tay trực tiếp trên IDE web → chống báo nhầm.';
    } else if (externalIdePlausible) {
      // Fair external Dev-C++ / VS Code / PDF paste: rely purely on static AI stylometry!
      if (staticScore <= 34) {
        finalScore = Math.round(clamp(staticScore * 0.65, 0, 24));
        verificationNote = 'Đã kiểm duyệt công bằng: dán code có văn phong HSG tự nhiên (khớp tự code Dev-C++/VS Code) → An toàn.';
      } else {
        finalScore = Math.round(clamp(staticScore * 0.90 + 4, 0, 94));
        verificationNote = 'Lưu ý: dán code có nhiều đặc trưng văn phong AI — GV nên kiểm tra mã nguồn.';
      }
    } else if (hasStrongFastPasteProof && staticScore >= 36) {
      // DOUBLE PROOF: Rapid away->paste + clear AI stylometry!
      finalScore = Math.round(clamp(0.48 * staticScore + 0.52 * behaviorScore + 14, 72, 99));
      verificationNote = 'Kiểm duyệt chéo tin cậy cao: khớp đồng thời tốc độ dán bất thường lẫn văn phong AI.';
    } else if (hasStrongFastPasteProof && staticScore < 36) {
      // CRITICAL v3 ANTI-FALSE-POSITIVE RULE:
      // If static code looks 100% natural Vietnamese HSG code (humanHits >= 1 or staticScore <= 12),
      // NEVER scream red/orange just from a paste event — keep in Low/Medium range!
      if (humanHits.length >= 1 || staticScore <= 12) {
        finalScore = Math.round(clamp(16 + staticScore * 0.5 + behaviorScore * 0.22, 18, 42));
        verificationNote = 'Đã giảm báo nhầm v3: có dán nhanh nhưng văn phong C++ hoàn toàn tự nhiên (khớp tự code ngoài / chép lại bài cũ).';
      } else {
        finalScore = Math.round(clamp(behaviorScore * 0.62 + staticScore * 0.45, 42, 68));
        verificationNote = 'Có dấu hiệu dán nhanh sau khi rời tab nhưng ít dấu hiệu văn phong AI — GV nên xem thêm ngữ cảnh.';
      }
    } else {
      finalScore = Math.round(clamp(staticScore * 0.62 + behaviorScore * 0.38, 0, 95));
    }
  } else {
    if (refSimilarity >= 0.88 && activeCodeLines.length >= 18) {
      finalScore = Math.round(clamp(staticScore + 16, 0, 95));
    }
    if (distinctStaticCategories.size >= 2 && staticScore >= 60) confidence = 'high';
  }

  // CROSS-VERIFICATION GUARDRAIL: never flag >= 70% from a single isolated signal!
  if (finalScore >= 70 && distinctPositiveCategories.size < 2) {
    finalScore = Math.min(finalScore, 60);
    confidence = 'medium';
    verificationNote = verificationNote || 'Kiểm duyệt chéo: mới chỉ có 1 nhóm tín hiệu đơn lẻ → giữ mức trung bình để tránh báo oan.';
  }

  // Short-code protection: tiny beginner problems (<= 12 active lines)
  if (activeCodeLines.length <= 12 && !(hasStrongFastPasteProof && distinctStaticCategories.size >= 2)) {
    finalScore = Math.min(finalScore, 42);
  }

  signals.sort((a, b) => b.weight - a.weight);

  const risk = getAiRiskMeta(finalScore);
  const topPositive = signals.filter(x => x.weight > 0).slice(0, 3);
  const topReasons = topPositive.length
    ? topPositive.map(x => x.label).join(' · ')
    : (externalIdePlausible
        ? 'Phong cách C++ tự nhiên (tương thích Dev-C++/VS Code ngoài)'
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
