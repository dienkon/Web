// ============================================================================
//  HSG·OJ — Client-Side Anti-Tampermonkey & Judge Integrity Shield
//  Protects against:
//    1. Userscript / Tampermonkey fetch() & Response mocking ("Ko mã nguồn luôn")
//    2. Synthetic/forged Response objects (CORS + URL internal-slot brand check)
//    3. Empty / stub C++ source code claiming AC or partial points
//    4. Randomized C++17 Godbolt Canary probe to defeat blind API interceptors
//    5. Automated timer-loop farming scanners ("Cho thời gian nó quét qua")
//    6. Real Exam Mode event-suppression tampering (polling watchdog)
// ============================================================================

const _nativeFetch = typeof window !== 'undefined' && typeof window.fetch === 'function'
  ? window.fetch.bind(window)
  : null;
const _nativeFnToString = Function.prototype.toString;
const _nativePerfNow = typeof performance !== 'undefined' && typeof performance.now === 'function'
  ? performance.now.bind(performance)
  : () => Date.now();
const _nativeDateNow = Date.now;
const _respTypeGetter = typeof Response !== 'undefined'
  ? Object.getOwnPropertyDescriptor(Response.prototype, 'type')?.get || null
  : null;
const _respUrlGetter = typeof Response !== 'undefined'
  ? Object.getOwnPropertyDescriptor(Response.prototype, 'url')?.get || null
  : null;
const _respStatusGetter = typeof Response !== 'undefined'
  ? Object.getOwnPropertyDescriptor(Response.prototype, 'status')?.get || null
  : null;
const _nativeRespJson = typeof Response !== 'undefined' ? Response.prototype.json : null;
const _nativeRespText = typeof Response !== 'undefined' ? Response.prototype.text : null;

const CADENCE_STORAGE_KEY = 'hsgoj_sec_cadence_v1';

function isNativeFunction(fn) {
  if (typeof fn !== 'function') return false;
  try {
    const src = _nativeFnToString.call(fn);
    return /\{\s*\[native code\]\s*\}/.test(src);
  } catch (_) {
    return false;
  }
}

export function safePerfNow() {
  try {
    return _nativePerfNow();
  } catch (_) {
    return _nativeDateNow();
  }
}

export function safeFetch(input, init) {
  if (_nativeFetch) return _nativeFetch(input, init);
  return window.fetch(input, init);
}

export function scanUserscriptEnvironment() {
  const hardFlags = [];
  const softFlags = [];

  try {
    if (!isNativeFunction(_nativeFnToString)) {
      softFlags.push({
        id: 'fn_tostring_hooked',
        label: 'Function.prototype.toString được bọc bởi tiện ích trình duyệt',
        detail: 'Phát hiện wrapper trên Function.prototype.toString (chỉ ghi nhận kiểm toán, không chặn nộp bài).',
      });
    }

    if (typeof window !== 'undefined') {
      if (!isNativeFunction(window.fetch)) {
        softFlags.push({
          id: 'window_fetch_hooked',
          label: 'window.fetch được bọc (tiện ích trình duyệt hoặc script ngoài)',
          detail: 'Hàm fetch không còn nguyên bản [native code] — vẫn kiểm chứng kết quả thật qua CORS Brand & Canary GCC.',
        });
      }
      if (typeof Response !== 'undefined') {
        if (!isNativeFunction(Response.prototype.json)) {
          softFlags.push({
            id: 'response_json_hooked',
            label: 'Response.prototype.json được bọc bởi tiện ích trình duyệt',
            detail: 'Ghi nhận lớp kiểm toán mềm (không chặn nếu vượt qua kiểm chứng CORS & Canary GCC).',
          });
        }
        if (_respTypeGetter && !isNativeFunction(_respTypeGetter)) {
          softFlags.push({
            id: 'response_type_hooked',
            label: 'Response.prototype.type getter có can thiệp',
            detail: 'Ghi nhận kiểm toán mềm trên Response.prototype.type.',
          });
        }
        if (_respUrlGetter && !isNativeFunction(_respUrlGetter)) {
          softFlags.push({
            id: 'response_url_hooked',
            label: 'Response.prototype.url getter có can thiệp',
            detail: 'Ghi nhận kiểm toán mềm trên Response.prototype.url.',
          });
        }
      }

      // Userscript manager globals (strictly userscript-specific, zero overlap with normal extensions)
      const usGlobals = [
        'GM_info',
        'GM_xmlhttpRequest',
        'GM_getValue',
        'GM_setValue',
        'GM_addStyle',
        'unsafeWindow',
      ].filter(k => {
        try { return typeof window[k] !== 'undefined'; } catch (_) { return false; }
      });

      if (usGlobals.length > 0) {
        softFlags.push({
          id: 'userscript_globals',
          label: `Phát hiện môi trường Userscript (${usGlobals.slice(0, 3).join(', ')})`,
          detail: 'Trình duyệt đang nạp biến toàn cục từ Tampermonkey / Violentmonkey / Greasemonkey trên trang chấm bài.',
        });
      }

      try {
        if (window.external && (window.external.Tampermonkey || window.external.Violentmonkey)) {
          softFlags.push({
            id: 'tampermonkey_external',
            label: 'Phát hiện tiện ích Tampermonkey đang hoạt động',
            detail: 'window.external cho thấy trình quản lý userscript đang chạy trong trang.',
          });
        }
      } catch (_) {}

      try {
        const injected = document.querySelectorAll(
          'script[src*="tampermonkey"], script[src*="violentmonkey"], script[src*="greasemonkey"], script[id*="tampermonkey"], script[id*="userscript"]'
        );
        if (injected && injected.length > 0) {
          softFlags.push({
            id: 'userscript_dom_tag',
            label: 'Phát hiện thẻ <script> tiêm bởi Userscript',
            detail: `Tìm thấy ${injected.length} thẻ script bất thường trong DOM.`,
          });
        }
      } catch (_) {}

      if (typeof XMLHttpRequest !== 'undefined' && !isNativeFunction(XMLHttpRequest.prototype.send)) {
        softFlags.push({
          id: 'xhr_hooked',
          label: 'XMLHttpRequest.prototype.send bị ghi đè',
          detail: 'Có script đang móc nối (hook) yêu cầu XHR trên trang.',
        });
      }
    }
  } catch (_) {}

  return {
    hardTamper: hardFlags.length > 0,
    hardFlags,
    softFlags,
    summary: [...hardFlags, ...softFlags].map(f => f.label).join(' · '),
  };
}

export function verifyGodboltResponseBrand(res, expectedPrefix = 'https://godbolt.org/api/compiler/') {
  if (!res || typeof Response === 'undefined' || !(res instanceof Response)) {
    return { ok: false, reason: 'Phản hồi không phải đối tượng Response gốc của trình duyệt (nghi giả lập mock fetch).' };
  }
  try {
    const rType = _respTypeGetter ? _respTypeGetter.call(res) : res.type;
    const rUrl = _respUrlGetter ? _respUrlGetter.call(res) : res.url;
    const rStatus = _respStatusGetter ? _respStatusGetter.call(res) : res.status;

    // Cross-origin fetch to godbolt.org MUST have type === 'cors' and non-empty matching url.
    // A synthetic `new Response(...)` created by Tampermonkey always has type === 'default' and url === ''!
    if (rType !== 'cors') {
      return {
        ok: false,
        reason: `Phản hồi Cloud Judge giả mạo (Response.type="${rType}", yêu cầu "cors").`,
      };
    }
    if (!String(rUrl || '').startsWith(expectedPrefix)) {
      return {
        ok: false,
        reason: `URL phản hồi không khớp máy chủ biên dịch thật (url="${String(rUrl || '').slice(0, 60)}").`,
      };
    }
    if (typeof rStatus !== 'number' || rStatus < 200 || rStatus >= 300) {
      return { ok: false, reason: `HTTP status bất thường (${rStatus}).` };
    }
    return { ok: true, reason: '' };
  } catch (err) {
    return {
      ok: false,
      reason: `Đối tượng Response không vượt qua kiểm tra internal-slot (${err?.message || 'TypeError'}).`,
    };
  }
}

export async function readVerifiedJson(res) {
  if (_nativeRespJson && isNativeFunction(_nativeRespJson)) {
    return await _nativeRespJson.call(res);
  }
  if (_nativeRespText && isNativeFunction(_nativeRespText)) {
    return JSON.parse(await _nativeRespText.call(res));
  }
  return await res.json();
}

// Randomized C++17 Compiler Canary Check:
// Sends a unique random arithmetic expression (a * b + c) to godbolt.org.
// Any Tampermonkey hook returning canned/mocked outputs instead of real GCC compilation FAILS instantly!
export async function runGodboltCanaryCheck() {
  const a = 1200 + Math.floor(Math.random() * 8500);
  const b = 110 + Math.floor(Math.random() * 880);
  const c = 17 + Math.floor(Math.random() * 950);
  const expected = String(a * b + c);
  const canarySrc = `#include <iostream>\nint main(){long long x,y;if(std::cin>>x>>y)std::cout<<(x*y+${c})<<"\\n";return 0;}`;
  const t0 = safePerfNow();

  try {
    const res = await safeFetch('https://godbolt.org/api/compiler/g142/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        source: canarySrc,
        options: {
          userArguments: '-std=c++17 -O2 -fdiagnostics-color=never',
          compilerOptions: { executorRequest: true },
          filters: { execute: true },
          executeParameters: { args: '', stdin: `${a} ${b}\n` },
        },
      }),
    });
    const wallMs = Math.round(safePerfNow() - t0);
    const brand = verifyGodboltResponseBrand(res);
    if (!brand.ok) {
      return { ok: false, tamper: true, reason: `Canary Brand Fail: ${brand.reason}`, wallMs };
    }
    const d = await readVerifiedJson(res);
    const out = (d?.stdout || []).map(x => x.text).join('\n').trim();
    if (d?.code !== 0 || out !== expected) {
      return {
        ok: false,
        tamper: true,
        reason: `Canary C++17 sai kết quả (kỳ vọng "${expected}", nhận "${out.slice(0, 40)}") — nghi ngờ API Godbolt bị giả lập!`,
        wallMs,
      };
    }
    if (wallMs < 15) {
      return {
        ok: false,
        tamper: true,
        reason: `Canary phản hồi bất thường quá nhanh (${wallMs}ms) — nghi ngờ phản hồi giả cục bộ.`,
        wallMs,
      };
    }
    return { ok: true, tamper: false, reason: '', wallMs };
  } catch (err) {
    // Network blip (offline / transient 503) shouldn't accuse an honest student of tampering
    return { ok: true, tamper: false, skipped: true, reason: err?.message || 'network', wallMs: Math.round(safePerfNow() - t0) };
  }
}

function stripCppComments(code) {
  return String(code || '')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ');
}

export async function computeNormalizedSolDigest(code) {
  const norm = String(code || '').replace(/\s+/g, '');
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
    }
  } catch (_) {}
  return '';
}

// Validates that C++ code claiming AC / earned points is structurally real C++17 (blocks "Ko mã nguồn luôn" / stub code!)
export async function validateCppCodeForVerdict(code, verdict, earnedPoints, maxPoints, probMeta = null) {
  const raw = String(code || '');
  const noComments = stripCppComments(raw);
  const strippedLen = noComments.replace(/\s+/g, '').length;
  const hasMain = /\bmain\s*\(/.test(noComments);
  const hasOutput = /\b(cout|printf|puts|putchar|fwrite|write|ostream|cerr|fprintf|std::print)\b/.test(noComments);
  const claimsScore = verdict === 'AC' || Number(earnedPoints || 0) > 0;

  const hardFlags = [];
  const softFlags = [];

  if (claimsScore) {
    if (!hasMain) {
      hardFlags.push({
        id: 'missing_main_fn',
        label: 'Mã nguồn không có hàm main() nhưng lại báo có điểm / AC',
        detail: 'Không thể biên dịch và đạt điểm C++17 nếu thiếu hàm main().',
      });
    }
    if (strippedLen < 35) {
      hardFlags.push({
        id: 'stub_code_score',
        label: `Mã nguồn rỗng / quá ngắn (${strippedLen} ký tự) nhưng báo ${verdict} (${earnedPoints}/${maxPoints}đ)`,
        detail: 'Dấu hiệu giả mạo kết quả chấm không cần mã nguồn thật.',
      });
    }
    if (!hasOutput) {
      hardFlags.push({
        id: 'missing_output_stmt',
        label: 'Mã nguồn không có lệnh xuất kết quả (cout/printf) nhưng báo AC/có điểm',
        detail: 'Chương trình không in ra dữ liệu nào không thể khớp đáp án 20 test.',
      });
    }
  }

  // Exact digest comparison against hidden reference solution (without exposing reference code to client!)
  if (probMeta?.solDigest && raw.trim().length >= 30) {
    const digest = await computeNormalizedSolDigest(raw);
    if (digest && digest === probMeta.solDigest) {
      softFlags.push({
        id: 'exact_ref_solution_digest',
        label: 'Trùng khớp 100% mã băm (SHA-256) lời giải mẫu hệ thống',
        detail: 'Mã nguồn giống hệt từng ký tự với code mẫu gốc sau khi bỏ khoảng trắng.',
      });
    }
  }

  return {
    hardTamper: hardFlags.length > 0,
    hardFlags,
    softFlags,
    strippedLen,
  };
}

// Tracks rolling submission cadence in session to catch automated Tampermonkey timer scanners ("Cho thời gian nó quét qua")
export function recordSubmitCadenceAndCheckBot(probCode, verdict, judgeWallMs, isCloudJudge) {
  const now = _nativeDateNow();
  const hardFlags = [];
  const softFlags = [];

  if (isCloudJudge && verdict === 'AC' && Number(judgeWallMs || 0) > 0 && Number(judgeWallMs) < 180) {
    hardFlags.push({
      id: 'impossible_cloud_speed',
      label: `Chấm Cloud 20 test hoàn thành bất khả thi trong ${Math.round(judgeWallMs)}ms`,
      detail: 'Biên dịch & chạy 20 test qua API Cloud GCC không thể nhanh hơn 180ms — dấu hiệu giả lập phản hồi cục bộ.',
    });
  }

  let history = [];
  try {
    const raw = sessionStorage.getItem(CADENCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) history = parsed.slice(-24);
    }
  } catch (_) {}

  history.push({ ts: now, probCode: String(probCode || ''), verdict: String(verdict || '') });
  try {
    sessionStorage.setItem(CADENCE_STORAGE_KEY, JSON.stringify(history.slice(-25)));
  } catch (_) {}

  // 1. Rapid distinct AC burst check
  const recent75s = history.filter(h => h.verdict === 'AC' && now - h.ts <= 75000);
  const distinctAc75s = new Set(recent75s.map(h => h.probCode));
  if (distinctAc75s.size >= 3) {
    softFlags.push({
      id: 'rapid_ac_burst_75s',
      label: `Bot / Quét tự động: đạt AC ${distinctAc75s.size} bài khác nhau chỉ trong 75 giây`,
      detail: `Các bài: ${Array.from(distinctAc75s).join(', ')}.`,
    });
  }

  const recent4m = history.filter(h => h.verdict === 'AC' && now - h.ts <= 240000);
  const distinctAc4m = new Set(recent4m.map(h => h.probCode));
  if (distinctAc4m.size >= 6) {
    softFlags.push({
      id: 'rapid_ac_burst_4m',
      label: `Quét bài hàng loạt: ${distinctAc4m.size} bài AC khác nhau trong 4 phút`,
      detail: 'Tốc độ giải bài vượt xa khả năng đọc đề & lập trình bình thường.',
    });
  }

  // 2. Metronomic timer-loop detector (e.g. setInterval firing every N seconds!)
  const recentSubs = history.slice(-5);
  if (recentSubs.length >= 4) {
    const gaps = [];
    for (let i = 1; i < recentSubs.length; i++) {
      const g = (recentSubs[i].ts - recentSubs[i - 1].ts) / 1000;
      if (g > 0.5 && g <= 120) gaps.push(g);
    }
    if (gaps.length >= 3) {
      const mean = gaps.reduce((s, x) => s + x, 0) / gaps.length;
      const variance = gaps.reduce((s, x) => s + (x - mean) * (x - mean), 0) / gaps.length;
      const cv = mean > 0 ? Math.sqrt(variance) / mean : 1;
      if (mean <= 95 && cv < 0.08) {
        softFlags.push({
          id: 'metronomic_timer_loop',
          label: `Nghi ngờ Script hẹn giờ tự động (chu kỳ đều ${mean.toFixed(1)}s, lệch ${Math.round(cv * 100)}%)`,
          detail: `Khoảng cách nộp bài đều đặn bất thường: ${gaps.map(g => g.toFixed(1) + 's').join(', ')}.`,
        });
      }
    }
  }

  return {
    hardTamper: hardFlags.length > 0,
    hardFlags,
    softFlags,
  };
}

// Secondary polling watchdog for Real Exam Mode (resists event-suppression without false-locking innocent browsers!)
let _examWatchdogTimer = null;
let _examWatchdogState = { hidden: false, unfocused: false, exitedFs: false, hadFullscreen: false };

export function startExamTamperWatchdog(onAnomaly, { trackFullscreen = false, graceMs = 3500 } = {}) {
  stopExamTamperWatchdog();
  const startedAt = _nativeDateNow();
  const initFs = Boolean(typeof document !== 'undefined' && document.fullscreenElement);
  _examWatchdogState = {
    hidden: typeof document !== 'undefined' && document.visibilityState === 'hidden',
    unfocused: typeof document !== 'undefined' && typeof document.hasFocus === 'function' && !document.hasFocus(),
    exitedFs: !initFs,
    hadFullscreen: Boolean(trackFullscreen || initFs),
  };
  _examWatchdogTimer = setInterval(() => {
    try {
      const now = _nativeDateNow();
      const isHidden = document.visibilityState === 'hidden';
      const isUnfocused = typeof document.hasFocus === 'function' && !document.hasFocus();
      const hasFsNow = Boolean(document.fullscreenElement);
      const isExitedFs = !hasFsNow;
      if (hasFsNow) _examWatchdogState.hadFullscreen = true;

      // Never emit false-positive lockouts during the initial startup grace window
      if (now - startedAt >= graceMs) {
        if (isHidden && !_examWatchdogState.hidden) {
          onAnomaly?.('watchdog_tab_hidden', 'Watchdog phát hiện chuyển tab / ẩn cửa sổ thi');
        } else if (isUnfocused && !_examWatchdogState.unfocused && !isHidden) {
          onAnomaly?.('watchdog_focus_lost', 'Watchdog phát hiện cửa sổ thi mất tiêu điểm');
        }
        if (_examWatchdogState.hadFullscreen && isExitedFs && !_examWatchdogState.exitedFs) {
          onAnomaly?.('watchdog_fs_exit', 'Watchdog phát hiện thoát chế độ Toàn màn hình');
        }
      }

      _examWatchdogState.hidden = isHidden;
      _examWatchdogState.unfocused = isUnfocused;
      _examWatchdogState.exitedFs = isExitedFs;
    } catch (_) {}
  }, 1500);
}

export function stopExamTamperWatchdog() {
  if (_examWatchdogTimer) {
    clearInterval(_examWatchdogTimer);
    _examWatchdogTimer = null;
  }
}
