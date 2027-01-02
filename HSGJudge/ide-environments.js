// ============================================================================
//  HSG·OJ — IDE Environments, Context Autocomplete, Custom Templates & Snapshots
//  - 3 Authentic IDE Modes:
//      1. 'web'    : Default HSG·OJ theme (Eclipse Light / Dracula Dark) + Basic C++ hints
//      2. 'vscode' : Authentic VS Code Dark+ colors, tab/status chrome + Full IntelliSense
//      3. 'devcpp' : Authentic Orwell/Embarcadero Dev-C++ 5.11 Classic Plus colors,
//                    Win32 chrome/status bar + NO live autocomplete (exam-faithful!)
//  - Local Custom Default Code Template (persisted per user in localStorage)
//  - Local Code Checkpoints / Snapshots with Line Diff & 1-click Restore
//  - Zero-AI Deterministic C++17 Static Pitfall Scanner (freopen, stack, endl, etc.)
// ============================================================================

const STORAGE_IDE_ENV_KEY = 'hsgoj_ide_env_v1';
const STORAGE_CPP_STD_KEY = 'hsgoj_cpp_std_v1';
const STORAGE_CUSTOM_TPL_KEY = 'hsgoj_custom_template_v1';
const STORAGE_NULL_MIGRATED_KEY = 'hsgoj_tpl_null_migrated_v1';
const STORAGE_SNAPSHOTS_KEY = 'hsgoj_code_snapshots_v1';

export const CPP_STANDARDS = {
  'c++17': { id: 'c++17', label: 'C++17', flag: '-std=c++17', desc: 'GCC C++17 (-O2 · hiện đại, mặc định)' },
  'c++98': { id: 'c++98', label: 'C++98', flag: '-std=c++98', desc: 'GCC C++98 (-O2 · chuẩn máy chấm HSG/Dev-C++ truyền thống)' },
  'c++14': { id: 'c++14', label: 'C++14', flag: '-std=c++14', desc: 'GCC C++14 (-O2)' },
  'c++11': { id: 'c++11', label: 'C++11', flag: '-std=c++11', desc: 'GCC C++11 (-O2)' },
};

export function getSavedCppStd() {
  try {
    const v = String(localStorage.getItem(STORAGE_CPP_STD_KEY) || '').toLowerCase();
    if (v && CPP_STANDARDS[v]) return v;
  } catch (_) {}
  return 'c++17';
}

export function saveCppStd(stdId) {
  const key = String(stdId || '').toLowerCase();
  const valid = CPP_STANDARDS[key] ? key : 'c++17';
  try { localStorage.setItem(STORAGE_CPP_STD_KEY, valid); } catch (_) {}
  return valid;
}

export function getCppStdMeta(stdId) {
  const key = String(stdId || '').toLowerCase();
  return CPP_STANDARDS[key] || CPP_STANDARDS['c++17'];
}

export const IDE_ENVIRONMENTS = {
  web: {
    id: 'web',
    shortLabel: 'Web',
    label: 'HSG·OJ Web',
    badgeIcon: '🌐',
    suggestMode: 'basic', // Ctrl+Space or >= 3 chars
    desc: 'Giao diện mặc định của web (tự theo Sáng/Tối) · Gợi ý cơ bản (Ctrl+Space hoặc gõ ≥ 3 ký tự)',
    statusHint: 'Gợi ý: Cơ bản (Ctrl+Space)',
  },
  vscode: {
    id: 'vscode',
    shortLabel: 'VS Code',
    label: 'VS Code Dark+',
    badgeIcon: '💙',
    suggestMode: 'full', // Full IntelliSense + STL member completion + snippets
    desc: 'Màu VS Code Dark+ chuẩn chỉnh · Bật đầy đủ IntelliSense, gợi ý hàm STL sau dấu chấm & snippet nhanh',
    statusHint: 'IntelliSense: BẬT (Ctrl+Space)',
  },
  devcpp: {
    id: 'devcpp',
    shortLabel: 'Dev-C++',
    label: 'Dev-C++ 5.11',
    badgeIcon: '⬜',
    suggestMode: 'none', // Exam-authentic: NO live autocomplete popup!
    desc: 'Màu Classic Plus y hệt Dev-C++ 5.11 (nền trắng, dấu đỏ, #include xanh lá, số tím) · Tắt gợi ý code chuẩn phòng thi',
    statusHint: 'Không gợi ý code (Chuẩn phòng thi)',
  },
};

export function getSavedIdeEnv() {
  try {
    const v = localStorage.getItem(STORAGE_IDE_ENV_KEY);
    if (v && IDE_ENVIRONMENTS[v]) return v;
  } catch (_) {}
  return 'web';
}

export function saveIdeEnv(envId) {
  const valid = IDE_ENVIRONMENTS[envId] ? envId : 'web';
  try { localStorage.setItem(STORAGE_IDE_ENV_KEY, valid); } catch (_) {}
  return valid;
}

export function resolveCodeMirrorTheme(envId, isSiteDark) {
  if (envId === 'vscode') return 'vscode-dark';
  if (envId === 'devcpp') return 'devcpp';
  return isSiteDark ? 'dracula' : 'eclipse';
}

// ============================================================================
//  CUSTOM CODEMIRROR C++ WRAPPER MODES FOR DEV-C++ 5.11 & VS CODE DARK+
//  (Wraps clike's text/x-c++src directly — avoids CodeMirror stateless overlay limit!)
// ============================================================================
const VSC_CONTROL_WORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break',
  'continue', 'return', 'goto', 'try', 'catch', 'throw', 'using', 'namespace',
]);

const VSC_STL_TYPES = new Set([
  'vector', 'string', 'pair', 'tuple', 'array', 'deque', 'list', 'forward_list',
  'set', 'multiset', 'unordered_set', 'map', 'multimap', 'unordered_map',
  'stack', 'queue', 'priority_queue', 'bitset', 'ios', 'ios_base', 'istream',
  'ostream', 'ifstream', 'ofstream', 'stringstream', 'istringstream', 'ostringstream',
  'size_t', 'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uint8_t', 'uint16_t',
  'uint32_t', 'uint64_t', 'll', 'ull', 'ld', 'pii', 'pll', 'vi', 'vll', 'vb', 'vs',
]);

let customModesRegistered = false;

function ensureCustomCppModesRegistered() {
  if (customModesRegistered || !window.CodeMirror) return;
  customModesRegistered = true;

  window.CodeMirror.defineMode('cpp-devcpp', (config) => {
    const base = window.CodeMirror.getMode(config, 'text/x-c++src');
    return {
      startState: () => ({ base: window.CodeMirror.startState(base) }),
      copyState: (st) => ({ base: window.CodeMirror.copyState(base, st.base) }),
      token(stream, st) {
        const start = stream.pos;
        const style = base.token(stream, st.base);
        const tok = stream.string.slice(start, stream.pos);
        if (style === null && /^[\[\]{}(),;:.+\-*\/=<>!&|%~^?]+$/.test(tok)) {
          return 'devcpp-sym';
        }
        if (style === 'string' && tok.startsWith("'")) {
          return 'devcpp-char';
        }
        return style;
      },
      indent: (st, textAfter) => (base.indent ? base.indent(st.base, textAfter) : window.CodeMirror.Pass),
      electricChars: base.electricChars,
      electricInput: base.electricInput,
      blockCommentStart: base.blockCommentStart,
      blockCommentEnd: base.blockCommentEnd,
      lineComment: base.lineComment,
      fold: base.fold,
    };
  });

  window.CodeMirror.defineMode('cpp-vscode', (config) => {
    const base = window.CodeMirror.getMode(config, 'text/x-c++src');
    return {
      startState: () => ({ base: window.CodeMirror.startState(base), afterInclude: false }),
      copyState: (st) => ({ base: window.CodeMirror.copyState(base, st.base), afterInclude: st.afterInclude }),
      token(stream, st) {
        // Highlight #include and its <header> / "header" cleanly like VS Code Dark+
        if (stream.sol()) {
          st.afterInclude = false;
          if (stream.match(/^\s*#\s*[A-Za-z_]\w*/)) {
            if (/include\b/.test(stream.current())) st.afterInclude = true;
            return 'vsc-preproc';
          }
        }
        if (st.afterInclude) {
          if (stream.eatSpace()) return null;
          if (stream.match(/^<[^>\n]+>/) || stream.match(/^"[^"\n]+"/)) {
            st.afterInclude = false;
            return 'vsc-inc';
          }
          st.afterInclude = false;
        }
        const start = stream.pos;
        const style = base.token(stream, st.base);
        const tok = stream.string.slice(start, stream.pos);
        if (style === 'keyword' && VSC_CONTROL_WORDS.has(tok)) {
          return 'vsc-ctrl';
        }
        if (style === 'variable') {
          const baseName = tok.includes('::') ? tok.split('::').pop() : tok;
          if (VSC_STL_TYPES.has(tok) || VSC_STL_TYPES.has(baseName)) return 'vsc-type';
          if (stream.match(/^\s*\(/, false)) return 'vsc-fn';
        }
        return style;
      },
      indent: (st, textAfter) => (base.indent ? base.indent(st.base, textAfter) : window.CodeMirror.Pass),
      electricChars: base.electricChars,
      electricInput: base.electricInput,
      blockCommentStart: base.blockCommentStart,
      blockCommentEnd: base.blockCommentEnd,
      lineComment: base.lineComment,
      fold: base.fold,
    };
  });
}

export function resolveCodeMirrorMode(envId) {
  ensureCustomCppModesRegistered();
  if (envId === 'devcpp') return 'cpp-devcpp';
  if (envId === 'vscode') return 'cpp-vscode';
  return 'text/x-c++src';
}

export function applyIdeEnvironmentToEditor(cm, envId, { isSiteDark = false, editorCard = null, statusBarEl = null, tabBarEl = null, probCode = 'main', cppStd = 'c++17' } = {}) {
  const env = IDE_ENVIRONMENTS[envId] ? envId : 'web';
  const stdMeta = getCppStdMeta(cppStd);
  ensureCustomCppModesRegistered();
  if (cm) {
    cm.setOption('mode', resolveCodeMirrorMode(env));
    cm.setOption('theme', resolveCodeMirrorTheme(env, isSiteDark));
    cm.setOption('autoCloseBrackets', true);
    cm.setOption('matchBrackets', true);
    cm.setOption('styleActiveLine', true);
    setTimeout(() => cm.refresh(), 0);
  }

  if (editorCard) {
    editorCard.classList.remove('ide-env-web', 'ide-env-vscode', 'ide-env-devcpp');
    editorCard.classList.add(`ide-env-${env}`);
  }

  if (tabBarEl) {
    if (env === 'vscode') {
      tabBarEl.style.display = 'flex';
      tabBarEl.className = 'ide-chrome-tabbar ide-chrome-vscode';
      tabBarEl.innerHTML = `
        <div class="vsc-tab-active">
          <span class="vsc-cpp-badge">${stdMeta.label}</span>
          <span class="mono">${probCode}.cpp</span>
          <span class="vsc-tab-dot" title="Tự động lưu cục bộ">●</span>
        </div>
        <div class="vsc-breadcrumb">HSG·OJ <span class="vsc-bc-sep">›</span> ${probCode}.cpp <span class="vsc-bc-sep">›</span> <span style="color:#dcdcaa;">main()</span></div>`;
    } else if (env === 'devcpp') {
      tabBarEl.style.display = 'flex';
      tabBarEl.className = 'ide-chrome-tabbar ide-chrome-devcpp';
      tabBarEl.innerHTML = `
        <div class="devcpp-tab-active">
          <span class="devcpp-file-ico">C++</span>
          <span>${probCode}.cpp</span>
        </div>
        <div class="devcpp-toolbar-meta">TDM-GCC / GCC 14.2 64-bit (${stdMeta.flag}) · Classic Plus</div>`;
    } else {
      tabBarEl.style.display = 'none';
      tabBarEl.innerHTML = '';
    }
  }

  if (statusBarEl && cm) {
    updateIdeStatusBar(cm, env, statusBarEl, '', cppStd);
  }
}

export function updateIdeStatusBar(cm, envId, statusBarEl, scannerBadgeHtml = '', cppStd = 'c++17') {
  if (!statusBarEl || !cm) return;
  const env = IDE_ENVIRONMENTS[envId] ? envId : 'web';
  const stdLabel = getCppStdMeta(cppStd).label;
  const cur = cm.getCursor();
  const sel = cm.getSelection() || '';
  const lines = cm.lineCount();
  const len = cm.getValue().length;
  const lineNum = cur.line + 1;
  const colNum = cur.ch + 1;

  statusBarEl.className = `ide-statusbar ide-sb-${env}`;
  if (env === 'devcpp') {
    statusBarEl.innerHTML = `
      <div class="sb-devcpp-cells">
        <span class="sb-cell">Line: <strong>${lineNum}</strong></span>
        <span class="sb-cell">Col: <strong>${colNum}</strong></span>
        <span class="sb-cell">Sel: <strong>${sel.length}</strong></span>
        <span class="sb-cell">Lines: <strong>${lines}</strong></span>
        <span class="sb-cell">Length: <strong>${len}</strong></span>
        <span class="sb-cell">${stdLabel}</span>
      </div>
      <div class="sb-right-group">
        ${scannerBadgeHtml}
        <span class="sb-env-note">Dev-C++ · Tắt gợi ý</span>
      </div>`;
  } else if (env === 'vscode') {
    statusBarEl.innerHTML = `
      <div class="sb-left-group">
        <span class="sb-vsc-remote">⚡ VS Code Dark+</span>
        <span>IntelliSense: BẬT</span>
        ${scannerBadgeHtml}
      </div>
      <div class="sb-right-group">
        <span>Ln ${lineNum}, Col ${colNum}${sel.length ? ` (${sel.length} selected)` : ''}</span>
        <span>Spaces: 4</span>
        <span>UTF-8</span>
        <span>${stdLabel}</span>
      </div>`;
  } else {
    statusBarEl.innerHTML = `
      <div class="sb-left-group">
        <span>Ln ${lineNum}, Col ${colNum} · ${lines} dòng</span>
        ${scannerBadgeHtml}
      </div>
      <div class="sb-right-group">
        <span>Gợi ý: Cơ bản (Ctrl+Space)</span>
        <span>${stdLabel}</span>
      </div>`;
  }
}

// ============================================================================
//  CONTEXT-AWARE C++17 AUTOCOMPLETE ENGINE (VS CODE FULL / WEB BASIC / DEV-C++ OFF)
// ============================================================================
const CPP_MEMBER_COMPLETIONS = [
  { label: 'push_back', insert: 'push_back($0)', kind: 'method', detail: 'void push_back(val) · O(1)' },
  { label: 'emplace_back', insert: 'emplace_back($0)', kind: 'method', detail: 'emplace_back(args...) · O(1)' },
  { label: 'pop_back', insert: 'pop_back()', kind: 'method', detail: 'void pop_back() · O(1)' },
  { label: 'push_front', insert: 'push_front($0)', kind: 'method', detail: 'deque push_front · O(1)' },
  { label: 'pop_front', insert: 'pop_front()', kind: 'method', detail: 'deque pop_front · O(1)' },
  { label: 'push', insert: 'push($0)', kind: 'method', detail: 'stack/queue/pq push' },
  { label: 'pop', insert: 'pop()', kind: 'method', detail: 'stack/queue/pq pop' },
  { label: 'top', insert: 'top()', kind: 'method', detail: 'stack / priority_queue top()' },
  { label: 'front', insert: 'front()', kind: 'method', detail: 'phần tử đầu tiên' },
  { label: 'back', insert: 'back()', kind: 'method', detail: 'phần tử cuối cùng' },
  { label: 'size', insert: 'size()', kind: 'method', detail: 'size_t size() · O(1)' },
  { label: 'length', insert: 'length()', kind: 'method', detail: 'string length() · O(1)' },
  { label: 'empty', insert: 'empty()', kind: 'method', detail: 'bool empty() · O(1)' },
  { label: 'clear', insert: 'clear()', kind: 'method', detail: 'xóa toàn bộ phần tử' },
  { label: 'begin', insert: 'begin()', kind: 'method', detail: 'iterator đầu' },
  { label: 'end', insert: 'end()', kind: 'method', detail: 'iterator cuối' },
  { label: 'rbegin', insert: 'rbegin()', kind: 'method', detail: 'reverse iterator đầu' },
  { label: 'rend', insert: 'rend()', kind: 'method', detail: 'reverse iterator cuối' },
  { label: 'first', insert: 'first', kind: 'prop', detail: 'pair.first' },
  { label: 'second', insert: 'second', kind: 'prop', detail: 'pair.second' },
  { label: 'resize', insert: 'resize($0)', kind: 'method', detail: 'resize(n, val)' },
  { label: 'assign', insert: 'assign($0)', kind: 'method', detail: 'assign(n, val)' },
  { label: 'reserve', insert: 'reserve($0)', kind: 'method', detail: 'cấp phát trước bộ nhớ' },
  { label: 'insert', insert: 'insert($0)', kind: 'method', detail: 'set/map insert · O(log N)' },
  { label: 'erase', insert: 'erase($0)', kind: 'method', detail: 'xóa phần tử / iterator' },
  { label: 'find', insert: 'find($0)', kind: 'method', detail: 'tìm phần tử / chuỗi con' },
  { label: 'count', insert: 'count($0)', kind: 'method', detail: 'đếm xuất hiện' },
  { label: 'lower_bound', insert: 'lower_bound($0)', kind: 'method', detail: 'set/map >= x · O(log N)' },
  { label: 'upper_bound', insert: 'upper_bound($0)', kind: 'method', detail: 'set/map > x · O(log N)' },
  { label: 'substr', insert: 'substr($0)', kind: 'method', detail: 'substr(pos, len)' },
  { label: 'tie', insert: 'tie(NULL)', kind: 'method', detail: 'cin.tie(NULL)' },
  { label: 'ignore', insert: 'ignore()', kind: 'method', detail: 'cin.ignore() trước getline' },
];

const CPP_CORE_ITEMS = [
  // Keywords & Types
  { label: 'long long', insert: 'long long ', kind: 'type', detail: '64-bit signed (±9.2×10¹⁸)' },
  { label: 'unsigned long long', insert: 'unsigned long long ', kind: 'type', detail: '64-bit unsigned' },
  { label: 'int', insert: 'int', kind: 'type', detail: '32-bit signed (±2.1×10⁹)' },
  { label: 'double', insert: 'double', kind: 'type', detail: '64-bit floating point' },
  { label: 'long double', insert: 'long double', kind: 'type', detail: '80/128-bit floating point' },
  { label: 'bool', insert: 'bool', kind: 'type', detail: 'true / false' },
  { label: 'char', insert: 'char', kind: 'type', detail: 'ký tự 1 byte' },
  { label: 'void', insert: 'void', kind: 'type', detail: 'không trả về' },
  { label: 'const', insert: 'const ', kind: 'keyword', detail: 'hằng số' },
  { label: 'struct', insert: 'struct ', kind: 'keyword', detail: 'kiểu cấu trúc' },
  { label: 'return', insert: 'return ', kind: 'keyword', detail: 'trả về kết quả' },
  { label: 'continue', insert: 'continue;', kind: 'keyword', detail: 'sang vòng lặp tiếp theo' },
  { label: 'break', insert: 'break;', kind: 'keyword', detail: 'thoát vòng lặp' },
  { label: 'NULL', insert: 'NULL', kind: 'keyword', detail: 'con trỏ rỗng chuẩn C++98 / C++17' },
  { label: 'nullptr', insert: 'nullptr', kind: 'keyword', detail: 'con trỏ rỗng C++11+' },
  { label: 'using namespace std;', insert: 'using namespace std;', kind: 'keyword', detail: 'không gian tên chuẩn' },
  // STL Containers
  { label: 'vector', insert: 'vector<$0>', kind: 'type', detail: 'mảng động STL' },
  { label: 'string', insert: 'string', kind: 'type', detail: 'chuỗi ký tự STL' },
  { label: 'pair', insert: 'pair<$0>', kind: 'type', detail: 'cặp giá trị (first, second)' },
  { label: 'map', insert: 'map<$0>', kind: 'type', detail: 'từ điển có thứ tự O(log N)' },
  { label: 'unordered_map', insert: 'unordered_map<$0>', kind: 'type', detail: 'bảng băm O(1) trung bình' },
  { label: 'set', insert: 'set<$0>', kind: 'type', detail: 'tập hợp tăng dần O(log N)' },
  { label: 'multiset', insert: 'multiset<$0>', kind: 'type', detail: 'đa tập hợp cho phép trùng' },
  { label: 'queue', insert: 'queue<$0>', kind: 'type', detail: 'hàng đợi FIFO (BFS)' },
  { label: 'deque', insert: 'deque<$0>', kind: 'type', detail: 'hàng đợi 2 đầu' },
  { label: 'stack', insert: 'stack<$0>', kind: 'type', detail: 'ngăn xếp LIFO' },
  { label: 'priority_queue', insert: 'priority_queue<$0>', kind: 'type', detail: 'hàng đợi ưu tiên (Heap)' },
  { label: 'bitset', insert: 'bitset<$0>', kind: 'type', detail: 'mảng bit tối ưu N/64' },
  { label: 'tuple', insert: 'tuple<$0>', kind: 'type', detail: 'bộ nhiều phần tử' },
  // I/O & Algorithms
  { label: 'cin', insert: 'cin >> $0', kind: 'var', detail: 'đọc dữ liệu chuẩn' },
  { label: 'cout', insert: 'cout << $0', kind: 'var', detail: 'xuất dữ liệu chuẩn' },
  { label: 'getline', insert: 'getline(cin, $0)', kind: 'fn', detail: 'đọc cả dòng có khoảng trắng' },
  { label: 'freopen', insert: 'freopen("$0.INP", "r", stdin);', kind: 'fn', detail: 'chuyển hướng đọc file .INP' },
  { label: 'sort', insert: 'sort($0)', kind: 'fn', detail: 'sort(first, last[, cmp]) · O(N log N)' },
  { label: 'stable_sort', insert: 'stable_sort($0)', kind: 'fn', detail: 'sắp xếp giữ nguyên thứ tự gốc' },
  { label: 'lower_bound', insert: 'lower_bound($0)', kind: 'fn', detail: 'vị trí đầu tiên >= x · O(log N)' },
  { label: 'upper_bound', insert: 'upper_bound($0)', kind: 'fn', detail: 'vị trí đầu tiên > x · O(log N)' },
  { label: 'binary_search', insert: 'binary_search($0)', kind: 'fn', detail: 'kiểm tra tồn tại x · O(log N)' },
  { label: 'reverse', insert: 'reverse($0)', kind: 'fn', detail: 'đảo ngược đoạn [l, r)' },
  { label: 'next_permutation', insert: 'next_permutation($0)', kind: 'fn', detail: 'sinh hoán vị tiếp theo' },
  { label: 'unique', insert: 'unique($0)', kind: 'fn', detail: 'loại phần tử trùng liên tiếp' },
  { label: 'max', insert: 'max($0)', kind: 'fn', detail: 'giá trị lớn hơn' },
  { label: 'min', insert: 'min($0)', kind: 'fn', detail: 'giá trị nhỏ hơn' },
  { label: 'max_element', insert: 'max_element($0)', kind: 'fn', detail: 'iterator tới phần tử lớn nhất' },
  { label: 'min_element', insert: 'min_element($0)', kind: 'fn', detail: 'iterator tới phần tử nhỏ nhất' },
  { label: 'swap', insert: 'swap($0)', kind: 'fn', detail: 'hoán đổi 2 biến' },
  { label: 'gcd', insert: 'gcd($0)', kind: 'fn', detail: 'ƯCLN (C++17 std::gcd)' },
  { label: 'lcm', insert: 'lcm($0)', kind: 'fn', detail: 'BCNN (C++17 std::lcm)' },
  { label: '__gcd', insert: '__gcd($0)', kind: 'fn', detail: 'ƯCLN GCC built-in' },
  { label: 'abs', insert: 'abs($0)', kind: 'fn', detail: 'giá trị tuyệt đối' },
  { label: 'sqrt', insert: 'sqrt($0)', kind: 'fn', detail: 'căn bậc hai' },
  { label: 'memset', insert: 'memset($0, 0, sizeof())', kind: 'fn', detail: 'gán nhanh byte (0 / -1 / 0x3f)' },
  { label: 'fill', insert: 'fill($0)', kind: 'fn', detail: 'gán giá trị toàn mảng/vector' },
  { label: 'iota', insert: 'iota($0, 0)', kind: 'fn', detail: 'điền dãy tăng dần 0, 1, 2...' },
  { label: 'fixed', insert: 'fixed << setprecision($0)', kind: 'fn', detail: 'in số thực cố định chữ số thập phân' },
  { label: 'setprecision', insert: 'setprecision($0)', kind: 'fn', detail: 'số chữ số sau dấu phẩy' },
  { label: 'make_pair', insert: 'make_pair($0)', kind: 'fn', detail: 'tạo pair<A, B>' },
  { label: 'to_string', insert: 'to_string($0)', kind: 'fn', detail: 'đổi số sang string' },
  { label: 'stoll', insert: 'stoll($0)', kind: 'fn', detail: 'đổi string sang long long' },
  { label: 'stoi', insert: 'stoi($0)', kind: 'fn', detail: 'đổi string sang int' },
  { label: '__builtin_popcountll', insert: '__builtin_popcountll($0)', kind: 'fn', detail: 'đếm số bit 1 (64-bit)' },
  { label: '__lg', insert: '__lg($0)', kind: 'fn', detail: 'floor(log2(x)) trong O(1)' },
  { label: 'INT_MAX', insert: 'INT_MAX', kind: 'var', detail: '2,147,483,647' },
  { label: 'LLONG_MAX', insert: 'LLONG_MAX', kind: 'var', detail: '9.22 × 10¹⁸' },
  { label: 'ios::sync_with_stdio', insert: 'ios::sync_with_stdio(false);\n    cin.tie(NULL);', kind: 'fn', detail: 'bật nhập xuất nhanh C++' },
];

const VSCODE_SNIPPETS = [
  { label: 'fori', insert: 'for (int i = 0; i < $0; i++) {\n    \n}', kind: 'snippet', detail: 'for (int i = 0; i < n; i++)' },
  { label: 'for1', insert: 'for (int i = 1; i <= $0; i++) {\n    \n}', kind: 'snippet', detail: 'for (int i = 1; i <= n; i++)' },
  { label: 'forj', insert: 'for (int j = 1; j <= $0; j++) {\n    \n}', kind: 'snippet', detail: 'for (int j = 1; j <= m; j++)' },
  { label: 'ford', insert: 'for (int i = $0; i >= 1; i--) {\n    \n}', kind: 'snippet', detail: 'vòng lặp ngược i = n .. 1' },
  { label: 'fastio', insert: 'ios::sync_with_stdio(false);\n    cin.tie(NULL);', kind: 'snippet', detail: 'Fast I/O C++98/C++17' },
  { label: 'vi', insert: 'vector<int> $0', kind: 'snippet', detail: 'vector<int>' },
  { label: 'vll', insert: 'vector<long long> $0', kind: 'snippet', detail: 'vector<long long>' },
  { label: 'pii', insert: 'pair<int, int> $0', kind: 'snippet', detail: 'pair<int, int>' },
  { label: 'pll', insert: 'pair<long long, long long> $0', kind: 'snippet', detail: 'pair<long long, long long>' },
  { label: 'all', insert: '$0.begin(), .end()', kind: 'snippet', detail: 'x.begin(), x.end()' },
  { label: 'pb', insert: 'push_back($0)', kind: 'snippet', detail: 'push_back(...)' },
  { label: 'll', insert: 'long long ', kind: 'snippet', detail: 'long long' },
  { label: '#include', insert: '#include <bits/stdc++.h>', kind: 'preproc', detail: 'Thư viện tổng hợp GCC C++17' },
  { label: '#define', insert: '#define $0', kind: 'preproc', detail: 'Định nghĩa macro' },
];

const KIND_BADGE = {
  method: { ch: 'm', cls: 'ac-k-method' },
  fn: { ch: 'ƒ', cls: 'ac-k-fn' },
  type: { ch: 'T', cls: 'ac-k-type' },
  keyword: { ch: 'K', cls: 'ac-k-kw' },
  snippet: { ch: '▣', cls: 'ac-k-snip' },
  var: { ch: 'x', cls: 'ac-k-var' },
  prop: { ch: 'p', cls: 'ac-k-var' },
  preproc: { ch: '#', cls: 'ac-k-kw' },
};

function extractDocIdentifiers(code, excludeWord) {
  const seen = new Set();
  const res = [];
  const re = /\b[A-Za-z_][A-Za-z0-9_]{1,28}\b/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    const w = m[0];
    if (w === excludeWord || seen.has(w)) continue;
    seen.add(w);
    res.push(w);
    if (res.length >= 120) break;
  }
  return res;
}

export function attachEnvironmentAutocomplete(cm, { getEnv, isRealExam, onDevCppHintBlocked } = {}) {
  const popup = document.createElement('div');
  popup.className = 'cm-ac-popup';
  popup.style.display = 'none';
  document.body.appendChild(popup);

  let isOpen = false;
  let items = [];
  let activeIdx = 0;
  let replaceFrom = null;
  let replaceTo = null;

  const hide = () => {
    isOpen = false;
    items = [];
    popup.style.display = 'none';
  };

  const accept = (idx = activeIdx) => {
    const it = items[idx];
    if (!it || !replaceFrom || !replaceTo) { hide(); return; }
    const raw = it.insert || it.label;
    const markerIdx = raw.indexOf('$0');
    const clean = markerIdx >= 0 ? raw.slice(0, markerIdx) + raw.slice(markerIdx + 2) : raw;

    cm.replaceRange(clean, replaceFrom, replaceTo, 'hsg-snippet');
    if (markerIdx >= 0) {
      const before = raw.slice(0, markerIdx).split('\n');
      const targetLine = replaceFrom.line + before.length - 1;
      const targetCh = before.length === 1
        ? replaceFrom.ch + before[0].length
        : before[before.length - 1].length;
      cm.setCursor({ line: targetLine, ch: targetCh });
    }
    hide();
    cm.focus();
  };

  const renderPopup = (envId) => {
    if (!items.length) { hide(); return; }
    popup.className = `cm-ac-popup ac-theme-${envId}`;
    const listHtml = items.map((it, idx) => {
      const kb = KIND_BADGE[it.kind] || KIND_BADGE.var;
      return `
        <div class="cm-ac-item ${idx === activeIdx ? 'active' : ''}" data-ac-idx="${idx}">
          <span class="cm-ac-icon ${kb.cls}">${kb.ch}</span>
          <span class="cm-ac-label">${it.label.replace(/</g, '&lt;')}</span>
          <span class="cm-ac-detail">${(it.detail || '').replace(/</g, '&lt;')}</span>
        </div>`;
    }).join('');
    popup.innerHTML = `<div class="cm-ac-list">${listHtml}</div>`;
    popup.style.display = 'block';
    isOpen = true;

    // Position near cursor
    const coords = cm.cursorCoords(true, 'window');
    const pw = 330;
    const ph = Math.min(240, popup.offsetHeight || 200);
    let left = coords.left;
    let top = coords.bottom + 4;
    if (left + pw > window.innerWidth - 10) left = Math.max(8, window.innerWidth - pw - 10);
    if (top + ph > window.innerHeight - 10) top = Math.max(8, coords.top - ph - 4);
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;

    popup.querySelectorAll('[data-ac-idx]').forEach(row => {
      row.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        accept(Number(row.dataset.acIdx));
      });
    });
  };

  const updateSelectionDom = () => {
    popup.querySelectorAll('[data-ac-idx]').forEach((el, idx) => {
      el.classList.toggle('active', idx === activeIdx);
    });
    popup.querySelector('.cm-ac-item.active')?.scrollIntoView({ block: 'nearest' });
  };

  const trigger = (manual = false) => {
    const envId = typeof getEnv === 'function' ? getEnv() : 'web';
    const cfg = IDE_ENVIRONMENTS[envId] || IDE_ENVIRONMENTS.web;

    // Dev-C++ mode: strictly NO autocomplete!
    if (cfg.suggestMode === 'none') {
      hide();
      if (manual && typeof onDevCppHintBlocked === 'function') onDevCppHintBlocked();
      return;
    }

    if (cm.somethingSelected()) { hide(); return; }
    const cur = cm.getCursor();
    const token = cm.getTokenAt(cur);
    if (token.type && (token.type.includes('comment') || token.type.includes('string'))) {
      hide();
      return;
    }

    const lineStr = cm.getLine(cur.line) || '';
    const beforeCursor = lineStr.slice(0, cur.ch);

    // Check member access after '.' or '->'
    const memberMatch = beforeCursor.match(/(?:\.|->)([A-Za-z_]\w*)?$/);
    const hashMatch = beforeCursor.match(/(#[A-Za-z_]*)$/);
    const wordMatch = beforeCursor.match(/([A-Za-z_]\w*)$/);

    let prefix = '';
    let pool = [];

    if (memberMatch) {
      prefix = memberMatch[1] || '';
      replaceFrom = { line: cur.line, ch: cur.ch - prefix.length };
      replaceTo = cur;
      pool = CPP_MEMBER_COMPLETIONS;
    } else if (hashMatch && cfg.suggestMode === 'full') {
      prefix = hashMatch[1];
      replaceFrom = { line: cur.line, ch: cur.ch - prefix.length };
      replaceTo = cur;
      pool = VSCODE_SNIPPETS.filter(x => x.label.startsWith('#'));
    } else if (wordMatch) {
      prefix = wordMatch[1];
      const minLen = manual ? 1 : (cfg.suggestMode === 'full' ? 2 : 3);
      if (prefix.length < minLen) { hide(); return; }
      replaceFrom = { line: cur.line, ch: cur.ch - prefix.length };
      replaceTo = cur;

      const allowSnippets = cfg.suggestMode === 'full' && !(typeof isRealExam === 'function' && isRealExam());
      const coreLabels = new Set();
      if (allowSnippets) {
        for (const s of VSCODE_SNIPPETS) {
          if (!s.label.startsWith('#')) { pool.push(s); coreLabels.add(s.label); }
        }
      }
      for (const c of CPP_CORE_ITEMS) {
        if (!coreLabels.has(c.label)) { pool.push(c); coreLabels.add(c.label); }
      }
      // Add local identifiers from current file
      const docWords = extractDocIdentifiers(cm.getValue(), prefix);
      for (const w of docWords) {
        if (!coreLabels.has(w)) {
          pool.push({ label: w, insert: w, kind: 'var', detail: 'biến / định danh trong file' });
          coreLabels.add(w);
        }
      }
    } else if (manual) {
      prefix = '';
      replaceFrom = cur;
      replaceTo = cur;
      pool = CPP_CORE_ITEMS;
    } else {
      hide();
      return;
    }

    const pLow = prefix.toLowerCase();
    const matched = pool
      .filter(it => {
        const l = it.label.toLowerCase();
        if (!pLow) return true;
        return l.includes(pLow) && l !== pLow;
      })
      .sort((a, b) => {
        const al = a.label.toLowerCase();
        const bl = b.label.toLowerCase();
        const aStarts = al.startsWith(pLow) ? 0 : 1;
        const bStarts = bl.startsWith(pLow) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        // Prefer snippets & methods slightly on tie in VS Code
        const aPr = a.kind === 'snippet' ? 0 : (a.kind === 'var' ? 2 : 1);
        const bPr = b.kind === 'snippet' ? 0 : (b.kind === 'var' ? 2 : 1);
        if (aPr !== bPr) return aPr - bPr;
        return al.length - bl.length;
      })
      .slice(0, 10);

    if (!matched.length) { hide(); return; }
    items = matched;
    activeIdx = 0;
    renderPopup(envId);
  };

  let inputDebounce = null;
  const onInputRead = (_cm, changeObj) => {
    if (!changeObj || changeObj.origin !== '+input') return;
    const ch = (changeObj.text || []).join('');
    if (!ch || /[\s;{}()[\],]/.test(ch)) { hide(); return; }
    clearTimeout(inputDebounce);
    inputDebounce = setTimeout(() => trigger(false), 45);
  };

  const onKeyDown = (_cm, e) => {
    if (e.ctrlKey && !e.altKey && !e.shiftKey && e.code === 'Space') {
      e.codemirrorIgnore = true;
      e.preventDefault();
      e.stopPropagation();
      trigger(true);
      return;
    }
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.codemirrorIgnore = true;
      e.preventDefault();
      activeIdx = (activeIdx + 1) % items.length;
      updateSelectionDom();
    } else if (e.key === 'ArrowUp') {
      e.codemirrorIgnore = true;
      e.preventDefault();
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      updateSelectionDom();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.codemirrorIgnore = true;
      e.preventDefault();
      accept(activeIdx);
    } else if (e.key === 'Escape') {
      e.codemirrorIgnore = true;
      e.preventDefault();
      hide();
    }
  };

  const onCursorActivity = () => {
    if (isOpen && cm.somethingSelected()) hide();
  };
  const onBlur = () => setTimeout(hide, 140);
  const onScroll = () => { if (isOpen) hide(); };

  cm.on('inputRead', onInputRead);
  cm.on('keydown', onKeyDown);
  cm.on('cursorActivity', onCursorActivity);
  cm.on('blur', onBlur);
  cm.on('scroll', onScroll);

  return {
    hide,
    trigger,
    destroy() {
      clearTimeout(inputDebounce);
      cm.off('inputRead', onInputRead);
      cm.off('keydown', onKeyDown);
      cm.off('cursorActivity', onCursorActivity);
      cm.off('blur', onBlur);
      cm.off('scroll', onScroll);
      popup.remove();
    },
  };
}

// ============================================================================
//  CUSTOM LOCAL DEFAULT CODE TEMPLATE MANAGER
// ============================================================================
export function getSystemDefaultTemplate(code = '{{CODE}}') {
  return `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);

    // Local Judge ho tro ca freopen lan cin/cout; Cloud Judge tu dong doc stdin
    // freopen("${code}.INP", "r", stdin);
    // freopen("${code}.OUT", "w", stdout);

    return 0;
}`;
}

export const TEMPLATE_PRESETS = [
  {
    id: 'system',
    label: 'Mặc định HSG·OJ',
    code: getSystemDefaultTemplate('{{CODE}}'),
  },
  {
    id: 'fileio',
    label: 'File I/O phòng thi (.INP/.OUT)',
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);

    freopen("{{CODE}}.INP", "r", stdin);
    freopen("{{CODE}}.OUT", "w", stdout);

    return 0;
}`,
  },
  {
    id: 'cp_pro',
    label: 'HSG Pro (Macros ll, pb, FOR)',
    code: `#include <bits/stdc++.h>
using namespace std;

typedef long long ll;
typedef pair<int, int> pii;
#define pb push_back
#define fi first
#define se second
#define all(x) (x).begin(), (x).end()
#define FOR(i, a, b) for (int i = (a); i <= (b); ++i)
#define FORD(i, a, b) for (int i = (a); i >= (b); --i)

const ll INF = 1000000000000000000LL;
const int MOD = 1000000007;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);

    // freopen("{{CODE}}.INP", "r", stdin);
    // freopen("{{CODE}}.OUT", "w", stdout);

    return 0;
}`,
  },
  {
    id: 'multitest',
    label: 'Đa bộ test (T testcases)',
    code: `#include <bits/stdc++.h>
using namespace std;

void solve() {
    
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);

    int T = 1;
    cin >> T;
    while (T--) solve();
    return 0;
}`,
  },
];

export function getSavedCustomTemplate() {
  try {
    let raw = localStorage.getItem(STORAGE_CUSTOM_TPL_KEY);
    if (raw !== null && raw.trim().length > 0) {
      if (!localStorage.getItem(STORAGE_NULL_MIGRATED_KEY) && /\bcin\.tie\s*\(\s*nullptr\s*\)/.test(raw)) {
        raw = raw.replace(/\bcin\.tie\s*\(\s*nullptr\s*\)/g, 'cin.tie(NULL)');
        localStorage.setItem(STORAGE_CUSTOM_TPL_KEY, raw);
        localStorage.setItem(STORAGE_NULL_MIGRATED_KEY, '1');
      }
      return raw;
    }
    return null;
  } catch (_) {
    return null;
  }
}

export function hasCustomTemplate() {
  return getSavedCustomTemplate() !== null;
}

export function saveCustomTemplate(codeStr) {
  const txt = String(codeStr || '');
  try {
    if (txt.trim()) localStorage.setItem(STORAGE_CUSTOM_TPL_KEY, txt);
    else localStorage.removeItem(STORAGE_CUSTOM_TPL_KEY);
  } catch (_) {}
}

export function clearCustomTemplate() {
  try { localStorage.removeItem(STORAGE_CUSTOM_TPL_KEY); } catch (_) {}
}

function resolveProblemFileCode(probOrCode) {
  if (!probOrCode) return '';
  if (typeof probOrCode === 'string') return probOrCode.trim();
  return String(probOrCode.displayCode || probOrCode.alias || probOrCode.code || '').trim();
}

export function resolveStarterTemplate(probOrCode) {
  const code = resolveProblemFileCode(probOrCode) || 'MAIN';
  const name = typeof probOrCode === 'object' ? (probOrCode?.name || code) : code;
  const custom = getSavedCustomTemplate();
  const base = custom !== null ? custom : getSystemDefaultTemplate('{{CODE}}');
  return base
    .replace(/\{\{CODE\}\}/g, code)
    .replace(/\{\{code\}\}/g, code.toLowerCase())
    .replace(/\{\{NAME\}\}/g, name);
}

let customTplModalEl = null;
let customTplCm = null;

export function openCustomTemplateModal(ctx, { prob = null, cmEditor = null, onApplied = null } = {}) {
  if (!customTplModalEl) {
    const el = document.createElement('div');
    el.id = 'customTplBackdrop';
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="modal" style="width:min(760px, 96vw);max-height:90vh;display:flex;flex-direction:column;">
        <div class="modal-hdr">
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">📄 Cài đặt Code Mẫu Mặc Định (Lưu trên máy)</h3>
          <button type="button" class="btn btn-sm" id="btnCloseCustomTpl">✕</button>
        </div>
        <div id="customTplBody" style="overflow-y:auto;display:flex;flex-direction:column;gap:10px;"></div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) closeCustomTemplateModal(); });
    el.querySelector('#btnCloseCustomTpl').addEventListener('click', closeCustomTemplateModal);
    customTplModalEl = el;
  }

  const esc = ctx.escapeHtml;
  const body = customTplModalEl.querySelector('#customTplBody');
  const currentTpl = getSavedCustomTemplate() ?? getSystemDefaultTemplate('{{CODE}}');
  const isCustom = hasCustomTemplate();
  const envId = getSavedIdeEnv();
  const isDark = document.body.classList.contains('dark-theme');

  body.innerHTML = `
    <div style="font-size:12.8px;color:var(--text-muted);line-height:1.5;">
      Code mẫu này được <strong>lưu cục bộ trên máy bạn</strong> và tự động nạp sẵn mỗi khi bạn mở bài tập mới (hoặc bấm <em>Khôi phục khung mẫu</em>).
      ${isCustom ? '<span class="badge badge-AC" style="margin-left:6px;">Đang dùng mẫu cá nhân</span>' : '<span class="tag-chip" style="margin-left:6px;">Đang dùng mẫu mặc định web</span>'}
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
        <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">Chọn nhanh:</span>
        ${TEMPLATE_PRESETS.map(p => `<button type="button" class="btn btn-sm" data-tpl-preset="${p.id}">${esc(p.label)}</button>`).join('')}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
        <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">Chèn biến:</span>
        <button type="button" class="btn btn-sm mono" data-tpl-var="{{CODE}}" title="Tự thay bằng mã bài viết HOA (vd: CHIA3)">{{CODE}}</button>
        <button type="button" class="btn btn-sm mono" data-tpl-var="{{code}}" title="Tự thay bằng mã bài viết thường (vd: chia3)">{{code}}</button>
        <button type="button" class="btn btn-sm mono" data-tpl-var="{{NAME}}" title="Tự thay bằng tên bài tập">{{NAME}}</button>
      </div>
    </div>

    <div id="customTplEditorWrap" class="tpl-cm-wrap ide-env-${envId}"></div>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px;">
      <button type="button" id="btnResetFactoryTpl" class="btn btn-sm">↺ Về mẫu gốc của web</button>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" id="btnSaveCustomTplOnly" class="btn btn-sm btn-soft">💾 Lưu làm mặc định</button>
        ${cmEditor && prob ? `<button type="button" id="btnSaveAndApplyTpl" class="btn btn-sm btn-primary">✨ Lưu &amp; Áp dụng cho ${esc(resolveProblemFileCode(prob))}</button>` : ''}
      </div>
    </div>`;

  customTplModalEl.classList.add('open');

  const host = body.querySelector('#customTplEditorWrap');
  customTplCm = window.CodeMirror(host, {
    value: currentTpl,
    mode: 'text/x-c++src',
    theme: resolveCodeMirrorTheme(envId, isDark),
    lineNumbers: true,
    indentUnit: 4,
    tabSize: 4,
    indentWithTabs: false,
    matchBrackets: true,
    autoCloseBrackets: true,
    styleActiveLine: true,
    extraKeys: {
      'Tab': (cm) => cm.replaceSelection('    ', 'end'),
    },
  });
  applyIdeEnvironmentToEditor(customTplCm, envId, { isSiteDark: isDark });
  setTimeout(() => customTplCm?.refresh(), 40);

  body.querySelectorAll('[data-tpl-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const pr = TEMPLATE_PRESETS.find(x => x.id === btn.dataset.tplPreset);
      if (pr && customTplCm) customTplCm.setValue(pr.code);
    });
  });

  body.querySelectorAll('[data-tpl-var]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!customTplCm) return;
      customTplCm.replaceSelection(btn.dataset.tplVar, 'end');
      customTplCm.focus();
    });
  });

  body.querySelector('#btnResetFactoryTpl')?.addEventListener('click', () => {
    clearCustomTemplate();
    customTplCm?.setValue(getSystemDefaultTemplate('{{CODE}}'));
    ctx.showToast('↺ Đã đặt lại code mẫu gốc mặc định của hệ thống', 'info', 2000);
  });

  body.querySelector('#btnSaveCustomTplOnly')?.addEventListener('click', () => {
    const val = customTplCm?.getValue() || '';
    if (!val.trim()) {
      clearCustomTemplate();
      ctx.showToast('Đã xóa mẫu cá nhân — dùng lại mẫu gốc', 'info', 1800);
    } else {
      saveCustomTemplate(val);
      ctx.showToast('💾 Đã lưu Code Mẫu Mặc Định trên máy của bạn!', 'ok', 2200);
    }
    closeCustomTemplateModal();
  });

  body.querySelector('#btnSaveAndApplyTpl')?.addEventListener('click', () => {
    const val = customTplCm?.getValue() || '';
    if (val.trim()) saveCustomTemplate(val);
    else clearCustomTemplate();
    if (cmEditor && prob) {
      const oldCode = cmEditor.getValue();
      if (oldCode.trim()) {
        saveCodeSnapshot(prob.code, oldCode, { label: 'Tự lưu trước khi áp dụng Code mẫu' });
      }
      const resolved = resolveStarterTemplate(prob);
      cmEditor.setValue(resolved);
      if (typeof onApplied === 'function') onApplied(resolved);
    }
    ctx.showToast(`✨ Đã lưu mặc định & áp dụng vào bài ${prob?.code || ''}!`, 'ok', 2200);
    closeCustomTemplateModal();
  });
}

export function closeCustomTemplateModal() {
  if (customTplModalEl) customTplModalEl.classList.remove('open');
  customTplCm = null;
}

// ============================================================================
//  LOCAL CODE CHECKPOINTS / SNAPSHOTS WITH LINE-BY-LINE DIFF
// ============================================================================
function readAllSnapshots() {
  try {
    const raw = localStorage.getItem(STORAGE_SNAPSHOTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function writeAllSnapshots(obj) {
  try { localStorage.setItem(STORAGE_SNAPSHOTS_KEY, JSON.stringify(obj)); } catch (_) {}
}

export function getCodeSnapshots(probCode) {
  const all = readAllSnapshots();
  return Array.isArray(all[probCode]) ? all[probCode] : [];
}

export function saveCodeSnapshot(probCode, code, { label = '', verdict = '', score = null } = {}) {
  if (!probCode || !String(code || '').trim()) return null;
  const all = readAllSnapshots();
  const list = Array.isArray(all[probCode]) ? all[probCode] : [];
  // Avoid exact duplicate of most recent snapshot
  if (list[0] && list[0].code === code && (!label || list[0].label === label)) {
    return list[0];
  }
  const now = new Date();
  const snap = {
    id: 'SN_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
    label: String(label || '').trim() || `Mốc ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`,
    code: String(code),
    lines: String(code).split('\n').length,
    verdict: verdict || '',
    score: typeof score === 'number' ? score : null,
    createdAt: now.toISOString(),
  };
  list.unshift(snap);
  if (list.length > 10) list.length = 10;
  all[probCode] = list;
  // Cap total stored problems to 60 oldest to keep localStorage clean
  const keys = Object.keys(all);
  if (keys.length > 60) {
    keys.sort((a, b) => ((all[b]?.[0]?.createdAt || '') > (all[a]?.[0]?.createdAt || '') ? 1 : -1));
    for (const k of keys.slice(60)) delete all[k];
  }
  writeAllSnapshots(all);
  return snap;
}

export function deleteCodeSnapshot(probCode, snapId) {
  const all = readAllSnapshots();
  const list = Array.isArray(all[probCode]) ? all[probCode].filter(x => x.id !== snapId) : [];
  if (list.length) all[probCode] = list;
  else delete all[probCode];
  writeAllSnapshots(all);
}

// Simple LCS line diff between saved snapshot and current editor code
function buildSimpleLineDiffHtml(oldText, newText, esc) {
  const a = String(oldText || '').split('\n');
  const b = String(newText || '').split('\n');
  const maxLines = 250;
  const aSlice = a.slice(0, maxLines);
  const bSlice = b.slice(0, maxLines);
  const m = aSlice.length, n = bSlice.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = aSlice[i] === bSlice[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows = [];
  let i = 0, j = 0, added = 0, removed = 0;
  while (i < m && j < n) {
    if (aSlice[i] === bSlice[j]) {
      rows.push({ kind: 'same', line: aSlice[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ kind: 'del', line: aSlice[i] });
      removed++; i++;
    } else {
      rows.push({ kind: 'add', line: bSlice[j] });
      added++; j++;
    }
  }
  while (i < m) { rows.push({ kind: 'del', line: aSlice[i++] }); removed++; }
  while (j < n) { rows.push({ kind: 'add', line: bSlice[j++] }); added++; }

  if (added === 0 && removed === 0) {
    return `<div class="snap-diff-same">✅ Mốc này giống hệt 100% code hiện tại trong trình soạn thảo.</div>`;
  }
  const html = rows.map(r => {
    const cls = r.kind === 'add' ? 'sd-add' : (r.kind === 'del' ? 'sd-del' : 'sd-same');
    const sign = r.kind === 'add' ? '+' : (r.kind === 'del' ? '-' : ' ');
    return `<div class="sd-line ${cls}"><span class="sd-sign">${sign}</span><span>${esc(r.line || ' ')}</span></div>`;
  }).join('');
  return `
    <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:5px;">
      So sánh <strong>Mốc đã lưu (-)</strong> vs <strong>Code hiện tại (+)</strong>:
      <span style="color:var(--danger);font-weight:700;">-${removed} dòng</span> ·
      <span style="color:var(--success);font-weight:700;">+${added} dòng</span>
    </div>
    <div class="snap-diff-box mono">${html}</div>`;
}

let snapModalEl = null;

export function openSnapshotsModal(ctx, { prob, cmEditor, getLastVerdict, onRestored } = {}) {
  if (!prob || !cmEditor) return;
  if (!snapModalEl) {
    const el = document.createElement('div');
    el.id = 'snapshotsBackdrop';
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="modal" style="width:min(820px, 96vw);max-height:88vh;display:flex;flex-direction:column;">
        <div class="modal-hdr">
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;" id="snapModalTitle">📌 Mốc Lưu Code Cục Bộ</h3>
          <button type="button" class="btn btn-sm" id="btnCloseSnaps">✕</button>
        </div>
        <div id="snapModalBody" style="overflow-y:auto;display:flex;flex-direction:column;gap:10px;"></div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) el.classList.remove('open'); });
    el.querySelector('#btnCloseSnaps').addEventListener('click', () => el.classList.remove('open'));
    snapModalEl = el;
  }

  const esc = ctx.escapeHtml;
  const dispProbCode = resolveProblemFileCode(prob) || prob.code;
  snapModalEl.querySelector('#snapModalTitle').textContent = `📌 Mốc Lưu Code Cục Bộ — ${dispProbCode}`;
  let selectedId = null;
  let viewMode = 'diff'; // 'diff' | 'raw'

  const render = () => {
    const body = snapModalEl.querySelector('#snapModalBody');
    const snaps = getCodeSnapshots(prob.code);
    if (!selectedId && snaps.length) selectedId = snaps[0].id;
    const sel = snaps.find(s => s.id === selectedId) || snaps[0] || null;
    const curCode = cmEditor.getValue();

    body.innerHTML = `
      <div class="snap-create-row">
        <input id="snapLabelInp" class="input" type="text" placeholder="Đặt tên mốc (vd: Subtask 1+2 12đ O(N^2), Trước khi đổi sang DP...)" style="flex:1;" />
        <button type="button" id="btnSaveSnapNow" class="btn btn-sm btn-primary">📌 Lưu mốc hiện tại</button>
      </div>
      <div style="font-size:12px;color:var(--text-muted);">
        Lưu tối đa 10 phiên bản/bài ngay trên trình duyệt — thoải mái thử tối ưu thuật toán mà không lo mất bản chạy đúng trước đó!
      </div>

      ${snaps.length ? `
        <div class="snap-layout">
          <div class="snap-list">
            ${snaps.map(s => {
              const dt = new Date(s.createdAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
              const active = sel && sel.id === s.id;
              return `
                <div class="snap-item ${active ? 'active' : ''}" data-snap-select="${s.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="font-size:12.5px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.label)}</strong>
                    ${s.verdict ? `<span class="badge badge-${esc(s.verdict)}" style="font-size:10px;padding:1px 5px;">${esc(s.verdict)}</span>` : ''}
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--text-muted);margin-top:3px;">
                    <span>${dt} · ${s.lines} dòng</span>
                    <button type="button" class="snap-del-btn" data-snap-del="${s.id}" title="Xóa mốc này">✕</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
          <div class="snap-preview">
            ${sel ? `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <div style="display:flex;gap:5px;">
                  <button type="button" class="btn btn-sm ${viewMode === 'diff' ? 'btn-primary' : ''}" data-snap-mode="diff">⇄ Diff với code hiện tại</button>
                  <button type="button" class="btn btn-sm ${viewMode === 'raw' ? 'btn-primary' : ''}" data-snap-mode="raw">📄 Xem toàn bộ mốc</button>
                </div>
                <button type="button" id="btnRestoreSnap" class="btn btn-sm btn-success">↺ Khôi phục mốc này</button>
              </div>
              ${viewMode === 'diff'
                ? buildSimpleLineDiffHtml(sel.code, curCode, esc)
                : `<pre class="snippet-pre" style="max-height:330px;overflow:auto;">${esc(sel.code)}</pre>`}
            ` : ''}
          </div>
        </div>
      ` : `<div style="text-align:center;padding:24px;color:var(--text-muted);border:1px dashed var(--border);border-radius:10px;">Chưa có mốc lưu nào cho bài <strong>${esc(dispProbCode)}</strong>. Hãy bấm <strong>📌 Lưu mốc hiện tại</strong> trước khi sửa lớn thuật toán!</div>`}
    `;

    body.querySelector('#btnSaveSnapNow')?.addEventListener('click', () => {
      const lbl = body.querySelector('#snapLabelInp')?.value || '';
      const lv = typeof getLastVerdict === 'function' ? getLastVerdict() : null;
      const saved = saveCodeSnapshot(prob.code, cmEditor.getValue(), {
        label: lbl,
        verdict: lv && lv.probCode === prob.code ? lv.verdict : '',
        score: lv && lv.probCode === prob.code ? lv.earnedPoints : null,
      });
      if (saved) {
        selectedId = saved.id;
        ctx.showToast(`📌 Đã lưu mốc: ${saved.label}`, 'ok', 1800);
        render();
      }
    });

    body.querySelectorAll('[data-snap-select]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-snap-del]')) return;
        selectedId = el.dataset.snapSelect;
        render();
      });
    });

    body.querySelectorAll('[data-snap-del]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteCodeSnapshot(prob.code, btn.dataset.snapDel);
        if (selectedId === btn.dataset.snapDel) selectedId = null;
        render();
      });
    });

    body.querySelectorAll('[data-snap-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        viewMode = btn.dataset.snapMode;
        render();
      });
    });

    body.querySelector('#btnRestoreSnap')?.addEventListener('click', () => {
      if (!sel) return;
      const nowCode = cmEditor.getValue();
      if (nowCode.trim() && nowCode !== sel.code) {
        saveCodeSnapshot(prob.code, nowCode, { label: 'Tự backup trước khi khôi phục' });
      }
      cmEditor.setValue(sel.code);
      if (typeof onRestored === 'function') onRestored(sel);
      snapModalEl.classList.remove('open');
      ctx.showToast(`↺ Đã khôi phục mốc "${sel.label}"`, 'ok', 2000);
    });
  };

  render();
  snapModalEl.classList.add('open');
}

// ============================================================================
//  ZERO-AI DETERMINISTIC C++17 STATIC PITFALL SCANNER
// ============================================================================
function stripStringsAndCommentsKeepLines(src) {
  const s = String(src || '');
  let out = '';
  let i = 0;
  while (i < s.length) {
    if (s[i] === '/' && s[i + 1] === '/') {
      while (i < s.length && s[i] !== '\n') { out += ' '; i++; }
    } else if (s[i] === '/' && s[i + 1] === '*') {
      out += '  '; i += 2;
      while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) {
        out += s[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < s.length) { out += '  '; i += 2; }
    } else if (s[i] === 'R' && s[i + 1] === '"') {
      // C++11 raw string literal R"delim(...)delim"
      const openParen = s.indexOf('(', i + 2);
      const nlPos = s.indexOf('\n', i + 2);
      if (openParen !== -1 && (nlPos === -1 || openParen < nlPos) && openParen - (i + 2) <= 16) {
        const delim = s.slice(i + 2, openParen);
        const endMarker = ')' + delim + '"';
        const endPos = s.indexOf(endMarker, openParen + 1);
        if (endPos !== -1) {
          const rawEnd = endPos + endMarker.length;
          for (let k = i; k < rawEnd; k++) out += s[k] === '\n' ? '\n' : ' ';
          i = rawEnd;
          continue;
        }
      }
      out += s[i]; i++;
    } else if (s[i] === '"') {
      out += '"'; i++;
      while (i < s.length && s[i] !== '"' && s[i] !== '\n') {
        if (s[i] === '\\' && i + 1 < s.length) { out += s[i + 1] === '\n' ? ' \n' : '  '; i += 2; continue; }
        out += ' ';
        i++;
      }
      if (i < s.length && s[i] === '"') { out += '"'; i++; }
    } else if (s[i] === "'") {
      // Ignore C++14 numeric digit separators like 1'000'000 or 0xFF'AA
      const prevCh = i > 0 ? s[i - 1] : '';
      const nextCh = i + 1 < s.length ? s[i + 1] : '';
      if (/[0-9a-fA-F]/.test(prevCh) && /[0-9a-fA-F]/.test(nextCh)) {
        out += "'"; i++;
        continue;
      }
      out += "'"; i++;
      while (i < s.length && s[i] !== "'" && s[i] !== '\n') {
        if (s[i] === '\\' && i + 1 < s.length) { out += '  '; i += 2; continue; }
        out += ' ';
        i++;
      }
      if (i < s.length && s[i] === "'") { out += "'"; i++; }
    } else {
      out += s[i]; i++;
    }
  }
  return out;
}

export function scanCppStaticPitfalls(rawCode, prob = null, { cppStd = 'c++17' } = {}) {
  const code = String(rawCode || '');
  if (!code.trim()) return [];
  const clean = stripStringsAndCommentsKeepLines(code);
  const rawLines = code.split('\n');
  const cleanLines = clean.split('\n');
  const findings = [];
  const probCode = resolveProblemFileCode(prob);

  // 1. Check active freopen filename mismatch! (Huge real HSG exam trap)
  if (probCode) {
    const freRe = /\bfreopen\s*\(\s*"([^"]+)"\s*,/g;
    for (let li = 0; li < rawLines.length; li++) {
      // Skip commented lines via cleanLines check
      if (!/\bfreopen\s*\(/.test(cleanLines[li])) continue;
      let m;
      while ((m = freRe.exec(rawLines[li])) !== null) {
        const fname = m[1].trim();
        const expectedInp = `${probCode}.INP`.toLowerCase();
        const expectedOut = `${probCode}.OUT`.toLowerCase();
        const fLow = fname.toLowerCase();
        if (fLow !== expectedInp && fLow !== expectedOut) {
          findings.push({
            level: 'err',
            line: li + 1,
            title: `Sai tên tệp freopen("${fname}")`,
            detail: `Bài hiện tại là ${probCode} — phải dùng "${probCode}.INP" / "${probCode}.OUT" (nếu sai tên tệp khi thi sẽ 0 điểm!).`,
          });
        }
      }
    }
  }

  // 2. Unbalanced braces/parentheses check
  let braceDepth = 0, parenDepth = 0, firstBadBraceLine = 0;
  for (let li = 0; li < cleanLines.length; li++) {
    for (const ch of cleanLines[li]) {
      if (ch === '{') braceDepth++;
      else if (ch === '}') {
        braceDepth--;
        if (braceDepth < 0 && !firstBadBraceLine) firstBadBraceLine = li + 1;
      } else if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth--;
    }
  }
  if (braceDepth !== 0) {
    findings.push({
      level: 'err',
      line: firstBadBraceLine || cleanLines.length,
      title: braceDepth > 0 ? `Thiếu ${braceDepth} dấu đóng ngoặc '}'` : `Dư ${-braceDepth} dấu đóng ngoặc '}'`,
      detail: 'Kiểm tra lại cặp ngoặc nhọn { } để tránh lỗi biên dịch CE.',
    });
  }
  if (parenDepth !== 0) {
    findings.push({
      level: 'err',
      line: cleanLines.length,
      title: parenDepth > 0 ? `Thiếu ${parenDepth} dấu đóng ngoặc ')'` : `Dư ${-parenDepth} dấu đóng ngoặc ')'`,
      detail: 'Kiểm tra lại cặp ngoặc tròn ( ).',
    });
  }

  // 3. Large static array inside main() or function body -> Stack Overflow RTE!
  //    Smart endl-in-loop warning: ONLY warn when endl is genuinely inside a loop
  //    whose estimated iteration count reaches >= 1,000,000 (10^6+).
  const parseCppNum = (raw) => {
    if (!raw) return 0;
    const s = String(raw).replace(/['_\s]/g, '').replace(/(?:u?ll|ul|ll|u|l)\b/gi, '');
    if (!s) return 0;
    // Handle simple product a*b
    if (/^[\d.eE+-]+(?:\*[\d.eE+-]+)+$/.test(s)) {
      return s.split('*').reduce((acc, part) => acc * (Number(part) || 0), 1);
    }
    // Handle simple sum a+b (e.g. 1e6+5)
    if (/^[\d.eE]+(?:\+[\d.eE]+)+$/.test(s)) {
      return s.split('+').reduce((acc, part) => acc + (Number(part) || 0), 0);
    }
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  // Extract numeric constants from code (#define MAXN 1000000, const int MAXN = 1e6 + 5)
  const codeConsts = new Map();
  for (const rl of rawLines) {
    const dm = rl.match(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+([^\s/]+)/);
    if (dm) {
      const val = parseCppNum(dm[2]);
      if (val > 0) codeConsts.set(dm[1], val);
    }
  }
  const constRe = /\b(?:constexpr|const)\s+(?:unsigned\s+)?(?:long\s+long|int|ll|size_t)\s+([A-Za-z_]\w*)\s*=\s*([^;,)]+)/g;
  let cm;
  while ((cm = constRe.exec(clean)) !== null) {
    const val = parseCppNum(cm[2]);
    if (val > 0) codeConsts.set(cm[1], val);
  }

  // Extract explicit problem constraints for loop-bound variables (ignoring indexed a_i, x_i, |a_i|)
  const probVarBounds = new Map();
  const probTextParts = [
    prob?.inputHtml || '',
    prob?.statementHtml || '',
    ...(Array.isArray(prob?.subtasksTable) ? prob.subtasksTable.map(s => s?.limit || '') : []),
  ];
  const probText = probTextParts.join(' ').replace(/<[^>]+>/g, ' ').replace(/\\,|\\;/g, '');
  const supMap = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  const normProbText = probText.replace(/10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, sups) => '10^' + sups.replace(/[⁰-⁹]/g, c => supMap[c] || ''));
  const boundRe = /(?<![|A-Za-z0-9_])([A-Za-z](?:\s*,\s*[A-Za-z])*)\s*(?:\\leq?|<=|≤|<)\s*(?:(\d+(?:\.\d+)?)\s*(?:\\times|\\cdot|×|·|\*)\s*)?(?:10\s*\^\s*\{?(\d{1,2})\}?|(\d{4,}))/g;
  let bm;
  while ((bm = boundRe.exec(normProbText)) !== null) {
    const varsPart = bm[1];
    // Skip if this immediately follows a subscript (already blocked by lookbehind, double check no underscore after)
    const mult = bm[2] ? Number(bm[2]) : 1;
    const val = bm[3] ? mult * Math.pow(10, Number(bm[3])) : Number(bm[4]);
    if (!Number.isFinite(val) || val <= 0) continue;
    for (const v of varsPart.split(',')) {
      const key = v.trim().toLowerCase();
      if (key && val > (probVarBounds.get(key) || 0)) {
        probVarBounds.set(key, val);
      }
    }
  }

  const resolveBoundExpr = (exprRaw) => {
    const expr = String(exprRaw || '').trim().replace(/^\(+|\)+$/g, '').trim();
    if (!expr) return 1;
    const direct = parseCppNum(expr);
    if (direct > 0) return direct;
    if (codeConsts.has(expr)) return codeConsts.get(expr);
    // e.g. 2 * n or n * m
    const mulM = expr.match(/^([A-Za-z0-9_.']+)\s*\*\s*([A-Za-z0-9_.']+)$/);
    if (mulM) {
      return resolveBoundExpr(mulM[1]) * resolveBoundExpr(mulM[2]);
    }
    // Strip simple +1 / -1 offset: n + 1, n - 1
    const baseVar = expr.replace(/\s*[+-]\s*\d+\s*$/, '').trim();
    if (codeConsts.has(baseVar)) return codeConsts.get(baseVar);
    if (/^[A-Za-z]$/.test(baseVar)) {
      return probVarBounds.get(baseVar.toLowerCase()) || 1;
    }
    return 1;
  };

  const extractParenContent = (str, openIdx) => {
    let p = 0;
    for (let i = openIdx; i < str.length; i++) {
      if (str[i] === '(') p++;
      else if (str[i] === ')') {
        p--;
        if (p === 0) return { inner: str.slice(openIdx + 1, i), closeIdx: i };
      }
    }
    return null;
  };

  const estimateLoopIters = (kind, inner) => {
    if (kind === 'for') {
      const parts = inner.split(';');
      if (parts.length === 3) {
        const [init, cond, step] = parts;
        // Logarithmic step (i *= 2, i /= 2, i <<= 1, i >>= 1) -> tiny iteration count
        if (/(?:\*=|\/=|<<=|>>=)/.test(step)) return 64;
        // Square-root loop (i * i <= N)
        const sqM = cond.match(/\w+\s*\*\s*\w+\s*<=?\s*([^&|,;]+)/);
        if (sqM) return Math.sqrt(resolveBoundExpr(sqM[1]));
        // Counting up: i < B, i <= B, i != B
        const upM = cond.match(/(?:<=?|!=)\s*([^&|,;]+)/);
        if (upM) return resolveBoundExpr(upM[1]);
        // Counting down: i >= 0 / i > 0 with init i = B
        if (/>=?/.test(cond)) {
          const initM = init.match(/=\s*([^,;]+)/);
          if (initM) return resolveBoundExpr(initM[1]);
        }
      }
      return 1;
    }
    // while (...)
    const decM = inner.match(/^\s*(?:--\s*([A-Za-z_]\w*)|([A-Za-z_]\w*)\s*--)\s*$/);
    if (decM) return resolveBoundExpr(decM[1] || decM[2]);
    const cmpM = inner.match(/(?:<=?)\s*([^&|,;]+)/);
    if (cmpM) return resolveBoundExpr(cmpM[1]);
    return 1;
  };

  const formatBigIter = (n) => {
    if (n >= 1e9) return `${Math.round(n / 1e9)}×10⁹`;
    if (n >= 1e8) return `${Math.round(n / 1e8)}×10⁸`;
    if (n >= 1e7) return `${Math.round(n / 1e7)}×10⁷`;
    if (n >= 1e6) return `${(n / 1e6 >= 10 ? Math.round(n / 1e6) : Number((n / 1e6).toFixed(1)))} triệu`;
    return String(Math.round(n));
  };

  let depth = 0;
  const loopStack = []; // { braceDepth, singleStmt, awaitingBody, est }
  let endlWarned = false;
  let bigArrWarned = false;
  let floatWarned = false;
  let shiftWarned = false;

  for (let li = 0; li < cleanLines.length; li++) {
    const ln = cleanLines[li];
    const trimmed = ln.trim();
    if (!trimmed) continue;

    // Resolve any pending single-line loop whose body starts on THIS line
    let popAfterLineCount = 0;
    for (let k = loopStack.length - 1; k >= 0; k--) {
      const top = loopStack[k];
      if (top.awaitingBody) {
        top.awaitingBody = false;
        if (trimmed.startsWith('{')) {
          top.singleStmt = false;
        } else {
          // Body is this single statement line (unless this line itself opens another loop header)
          popAfterLineCount++;
        }
      }
    }

    // Check if this line starts a for(...) or while(...) loop (skip do-while closing `while(...);`)
    let sameLineLoopEst = 1;
    let sameLineLoopHasEndl = false;
    const loopRe = /\b(for|while)\s*\(/g;
    let lm;
    while ((lm = loopRe.exec(ln)) !== null) {
      const kind = lm[1];
      const openIdx = ln.indexOf('(', lm.index);
      const parsed = extractParenContent(ln, openIdx);
      if (!parsed) continue;
      const tail = ln.slice(parsed.closeIdx + 1).trim();
      // Ignore `do { ... } while (...);`
      if (kind === 'while' && tail.startsWith(';') && /^\s*\}\s*while\b/.test(ln)) continue;

      // Exact brace depth right before this loop header on the same line
      let localDepth = depth;
      for (let ci = 0; ci < lm.index; ci++) {
        if (ln[ci] === '{') localDepth++;
        else if (ln[ci] === '}') localDepth = Math.max(0, localDepth - 1);
      }

      const est = estimateLoopIters(kind, parsed.inner);
      if (tail.startsWith('{') || tail.includes('{')) {
        loopStack.push({ braceDepth: localDepth, singleStmt: false, awaitingBody: false, est });
      } else if (tail.length > 0 && !tail.startsWith(';')) {
        // Same-line single-statement loop body: ends at the FIRST semicolon!
        const firstStmt = tail.split(';')[0];
        sameLineLoopEst *= Math.max(1, est);
        if (/\bendl\b/.test(firstStmt)) sameLineLoopHasEndl = true;
      } else if (tail.length === 0) {
        // Body will appear on the next non-empty line
        loopStack.push({ braceDepth: localDepth, singleStmt: true, awaitingBody: true, est });
      }
    }

    // Large static array declared inside a block (depth >= 1)
    if (depth >= 1 && !bigArrWarned && !/\bstatic\b/.test(ln)) {
      const arrM = ln.match(/\b(?:int|long\s+long|ll|double|char|bool)\s+[A-Za-z_]\w*\s*\[\s*(\d{6,})\s*\]/);
      if (arrM) {
        bigArrWarned = true;
        findings.push({
          level: 'warn',
          line: li + 1,
          title: `Khai báo mảng lớn [${arrM[1]}] trong hàm (dễ tràn Stack!)`,
          detail: 'Đưa mảng lớn ra biến toàn cục (ngoài main) hoặc dùng std::vector để tránh RTE.',
        });
      }
    }

    // Smart endl inside HUGE loop (>= 1,000,000 iterations)
    if (!endlWarned && ((loopStack.length > 0 && /\bendl\b/.test(ln)) || sameLineLoopHasEndl)) {
      let totalEst = sameLineLoopHasEndl ? sameLineLoopEst : 1;
      for (const lp of loopStack) totalEst *= Math.max(1, lp.est);
      if (totalEst >= 1_000_000) {
        endlWarned = true;
        findings.push({
          level: 'warn',
          line: li + 1,
          title: `Dùng endl trong vòng lặp lớn (~${formatBigIter(totalEst)} lần — nguy cơ TLE)`,
          detail: "Vòng lặp chạy từ hàng triệu lần trở lên — đổi sang '\\n' để tránh xả bộ đệm liên tục gây TLE.",
        });
      }
    }

    // float instead of double
    if (!floatWarned && /\bfloat\b/.test(ln)) {
      floatWarned = true;
      findings.push({
        level: 'warn',
        line: li + 1,
        title: 'Dùng kiểu float (sai số lớn)',
        detail: 'Trong thi HSG nên dùng double hoặc long double thay vì float (chỉ chính xác ~7 chữ số).',
      });
    }

    // 1 << k 32-bit overflow trap
    if (!shiftWarned && /\b1\s*<<\s*[A-Za-z_]/.test(ln) && !/\b1LL\s*<</i.test(ln)) {
      shiftWarned = true;
      findings.push({
        level: 'info',
        line: li + 1,
        title: 'Phép dịch bit 1 << k dễ tràn 32-bit nếu k ≥ 31',
        detail: 'Nếu k có thể ≥ 31, hãy viết 1LL << k để ép kiểu 64-bit.',
      });
    }

    for (const ch of ln) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth = Math.max(0, depth - 1);
        while (loopStack.length > 0 && !loopStack[loopStack.length - 1].singleStmt && depth <= loopStack[loopStack.length - 1].braceDepth) {
          loopStack.pop();
        }
      }
    }

    // Pop completed single-statement loops whose body executed on this line (and didn't open another awaiting loop)
    if (popAfterLineCount > 0 && !(loopStack.length > 0 && loopStack[loopStack.length - 1].awaitingBody)) {
      for (let p = 0; p < popAfterLineCount; p++) {
        if (loopStack.length > 0 && loopStack[loopStack.length - 1].singleStmt) {
          loopStack.pop();
        }
      }
    }
  }

  // 4. Missing Fast I/O when using cin/cout
  if (/\b(?:cin|cout)\b/.test(clean) && !/sync_with_stdio\s*\(\s*false\s*\)/.test(clean)) {
    const cinLine = cleanLines.findIndex(l => /\b(?:cin|cout)\b/.test(l)) + 1;
    findings.push({
      level: 'info',
      line: Math.max(1, cinLine),
      title: 'Chưa bật Fast I/O (ios::sync_with_stdio(false))',
      detail: 'Thêm ios::sync_with_stdio(false); cin.tie(NULL); ở đầu main() để tránh TLE trên test lớn.',
    });
  }

  // 4B. C++98 compatibility check: nullptr does not exist in C++98
  if (String(cppStd || '').toLowerCase() === 'c++98' && /\bnullptr\b/.test(clean)) {
    const npLine = cleanLines.findIndex(l => /\bnullptr\b/.test(l)) + 1;
    findings.push({
      level: 'warn',
      line: Math.max(1, npLine),
      title: 'Đang chọn chuẩn C++98 nhưng dùng nullptr (lỗi biên dịch CE!)',
      detail: 'Trong chuẩn C++98 không có từ khóa nullptr — hãy đổi sang NULL (vd: cin.tie(NULL);) hoặc chuyển bộ chạy sang C++17.',
    });
  }

  // 5. Mixing cin >> and getline without ignore/ws
  if (/\bcin\s*>>/.test(clean) && /\bgetline\s*\(\s*cin\b/.test(clean) && !/\b(?:ignore|ws)\b/.test(clean)) {
    const glLine = cleanLines.findIndex(l => /\bgetline\s*\(\s*cin\b/.test(l)) + 1;
    findings.push({
      level: 'warn',
      line: Math.max(1, glLine),
      title: 'Dùng getline(cin, ...) sau cin >> mà chưa có cin.ignore()',
      detail: 'Ký tự xuống dòng \\n còn sót lại sau cin >> sẽ làm getline() đọc chuỗi rỗng!',
    });
  }

  return findings;
}
