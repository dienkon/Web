/**
 * KAV Pro v10.0 — Complete Grade 10 (Toán lớp 10 Việt Nam) Master Solver Engine
 * Covers ALL 10 Chapters, ALL 87 Exercises, 15 Quizzes, 9 Unit Tests & Course Challenge (slug + slug-free):
 *  - Ch1: Mệnh đề & Tập hợp (intervals, subsets, ∩, ∪, \, set notation, Boolean Venn algebra, inclusion-exclusion)
 *  - Ch2: BPT & Hệ BPT bậc nhất 2 ẩn (point check, Graphie shaded half-planes, constraints, systems)
 *  - Ch3: Hệ thức lượng tam giác (right-triangle trig ratios, Law of Cosines, Law of Sines, Heron, word problems)
 *  - Ch4: Vectơ (equivalent vectors, graphical addition, components, unit vector, magnitude, ops, scalar matcher)
 *  - Ch5: Thống kê mẫu số liệu không ghép nhóm (mean, median, mode, missing value, displays, sorter, IQR, variance, SD)
 *  - Ch6: Hàm số & Đồ thị (vertical-line test, domain, categorizer, range, eval, parabolas grapher, Mafs point, radical eqs)
 *  - Ch7: Tọa độ Oxy (standard/slope-intercept line grapher, circle equation, features, Mafs circle graphing)
 *  - Ch8 & Ch10: Đại số tổ hợp & Nhị thức Newton (counting principle, A_n^k, C_n^k, anagrams, full binomial expansion)
 *  - Ch9: Xác suất cổ điển (sample spaces, simple probability, compound events/dice/coins, perm/comb probability)
 */
(function (root) {
  'use strict';

  // =========================================================================
  // 1. Shared Math, Fraction, Radical & LaTeX Utilities
  // =========================================================================
  function gcdInt(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b !== 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function factorialBig(n) {
    const k = Math.round(Number(n));
    if (!Number.isFinite(k) || k < 0 || k > 170) return 0n;
    let res = 1n;
    for (let i = 2n; i <= BigInt(k); i++) res *= i;
    return res;
  }

  function permBig(n, k) {
    n = Math.round(Number(n));
    k = Math.round(Number(k));
    if (k < 0 || k > n || n < 0) return 0n;
    let res = 1n;
    for (let i = 0; i < k; i++) res *= BigInt(n - i);
    return res;
  }

  function combBig(n, k) {
    n = Math.round(Number(n));
    k = Math.round(Number(k));
    if (k < 0 || k > n || n < 0) return 0n;
    if (k > n - k) k = n - k;
    let num = 1n;
    let den = 1n;
    for (let i = 1; i <= k; i++) {
      num *= BigInt(n - k + i);
      den *= BigInt(i);
    }
    return num / den;
  }

  function fracStr(num, den) {
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return '';
    if (Math.abs(num) < 1e-12) return '0';
    // Scale non-integers cleanly
    let n = num;
    let d = den;
    for (let p = 0; p < 6 && (Math.abs(n - Math.round(n)) > 1e-7 || Math.abs(d - Math.round(d)) > 1e-7); p++) {
      n *= 10;
      d *= 10;
    }
    n = Math.round(n);
    d = Math.round(d);
    if (d < 0) { n = -n; d = -d; }
    const g = gcdInt(n, d);
    n /= g;
    d /= g;
    return d === 1 ? String(n) : `${n}/${d}`;
  }

  function fracLatex(num, den) {
    const s = fracStr(num, den);
    if (!s.includes('/')) return s;
    const [a, b] = s.split('/');
    return a.startsWith('-') ? `-\\frac{${a.slice(1)}}{${b}}` : `\\frac{${a}}{${b}}`;
  }

  function roundToStr(val, decimals = 2) {
    if (!Number.isFinite(val)) return '';
    const f = Math.pow(10, decimals);
    const r = Math.round((val + Number.EPSILON * Math.sign(val || 1)) * f) / f;
    if (Math.abs(r) < 1e-12) return '0';
    return decimals === 0 ? String(Math.round(r)) : String(Number(r.toFixed(decimals)));
  }

  function fmtCleanNum(v) {
    if (!Number.isFinite(v)) return '';
    if (Math.abs(v) < 1e-9) return '0';
    if (Math.abs(v - Math.round(v)) < 1e-7) return String(Math.round(v));
    // Check clean terminating decimal up to 4 places
    for (let d = 1; d <= 4; d++) {
      const f = Math.pow(10, d);
      if (Math.abs(v * f - Math.round(v * f)) < 1e-6) {
        return String(Number(v.toFixed(d)));
      }
    }
    // Check small exact fraction
    for (let den = 2; den <= 36; den++) {
      const num = Math.round(v * den);
      if (Math.abs(v - num / den) < 1e-7) return fracStr(num, den);
    }
    return roundToStr(v, 2);
  }

  function simplifySqrt(nInt) {
    const n = Math.round(Number(nInt));
    if (!Number.isFinite(n) || n < 0) return null;
    if (n === 0) return { coeff: 0, rad: 1, latex: '0', plain: '0' };
    let out = 1;
    let rem = n;
    for (let p = 2; p * p <= rem; p++) {
      while (rem % (p * p) === 0) {
        out *= p;
        rem /= p * p;
      }
    }
    if (rem === 1) return { coeff: out, rad: 1, latex: String(out), plain: String(out) };
    const latex = out === 1 ? `\\sqrt{${rem}}` : `${out}\\sqrt{${rem}}`;
    return { coeff: out, rad: rem, latex, plain: latex };
  }

  function normalizeUnicodeMathLetters(str) {
    let out = '';
    for (const ch of String(str || '')) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x1D434 && cp <= 0x1D44D) out += String.fromCharCode(65 + (cp - 0x1D434)); // Italic A-Z
      else if (cp >= 0x1D44E && cp <= 0x1D467) out += String.fromCharCode(97 + (cp - 0x1D44E)); // Italic a-z
      else if (cp === 0x210E) out += 'h';
      else if (cp >= 0x1D400 && cp <= 0x1D419) out += String.fromCharCode(65 + (cp - 0x1D400)); // Bold A-Z
      else if (cp >= 0x1D41A && cp <= 0x1D433) out += String.fromCharCode(97 + (cp - 0x1D41A)); // Bold a-z
      else out += ch;
    }
    return out;
  }

  function unwrapLatexCommands(str, cmdRegex) {
    let out = String(str || '');
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      let res = '';
      let i = 0;
      const re = new RegExp(cmdRegex.source, 'g');
      while (i < out.length) {
        re.lastIndex = i;
        const m = re.exec(out);
        if (!m) { res += out.slice(i); break; }
        res += out.slice(i, m.index);
        let j = m.index + m[0].length;
        let depth = 1;
        let inner = '';
        while (j < out.length && depth > 0) {
          if (out[j] === '\\' && (out[j + 1] === '{' || out[j + 1] === '}')) {
            inner += out.slice(j, j + 2);
            j += 2;
            continue;
          }
          if (out[j] === '{') depth++;
          else if (out[j] === '}') depth--;
          if (depth === 0) { j++; break; }
          inner += out[j++];
        }
        if (depth === 0) {
          res += inner;
          i = j;
          changed = true;
        } else {
          res += m[0];
          i = m.index + m[0].length;
        }
      }
      out = res;
      if (!changed) break;
    }
    return out;
  }

  function normalizeLatexText(s) {
    let out = unwrapLatexCommands(
      normalizeUnicodeMathLetters(s)
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\u00A0/g, ' ')
        .replace(/\u2212|\u2013|\u2014/g, '-'),
      /\\(?:text|mathrm|mathbf|maroonE|goldE|blueE|greenE|purpleE|pinkE|redE|tealE|blueD|greenD|purpleD|redD|pinkD|goldD|maroonD|tealD|blue|green|purple|red|pink|orange|gold|maroon|teal)\s*\{/g
    )
      .replace(/\\(?:displaystyle|left|right|Large|large|small|footnotesize|scriptsize|tiny|huge|Huge|normalsize|Big|big|bigg|scriptstyle)\b/g, '')
      .replace(/\\(?:d|t)?frac(?![a-zA-Z])/g, '\\frac')
      .replace(/\\frac\s*([0-9a-zA-Z])\s*\{/g, '\\frac{$1}{')
      .replace(/\\frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])/g, '\\frac{$1}{$2}')
      .replace(/\\frac\{([^{}]+)\}\s*([0-9a-zA-Z])/g, '\\frac{$1}{$2}')
      .replace(/\\cdot|\\times/g, '*')
      .replace(/\\le\b|\\leq\b|≤/g, '<=')
      .replace(/\\ge\b|\\geq\b|≥/g, '>=')
      .replace(/\\ne\b|\\neq\b|≠/g, '!=')
      .replace(/\\infty/g, 'Infinity');
    // Collapse Vietnamese thousands separators (`1~000`, `6~000`, `12~500~000`) BEFORE replacing `~` with space!
    for (let k = 0; k < 3; k++) {
      out = out.replace(/(\d)\s*(?:~|\\,|\\ )\s*(\d{3})(?!\d)/g, '$1$2');
    }
    return out
      .replace(/~/g, ' ')
      .replace(/\{,\}/g, '.')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * 100% Chrome Extension MV3 CSP-safe recursive-descent math expression evaluator (ZERO `eval` / ZERO `Function`!).
   * Supports +, -, *, /, ^ / **, unary +/-, (), scientific notation, pi, sqrt, sin, cos, tan, abs, pow, log, exp.
   */
  function evalSafeArithmetic(exprStr) {
    const src = String(exprStr || '')
      .replace(/Math\.PI\b/g, String(Math.PI))
      .replace(/Math\.(sqrt|sin|cos|tan|abs|pow|log|exp)\b/g, '$1')
      .replace(/\*\*/g, '^')
      .replace(/\s+/g, '');
    if (!src) return NaN;
    let pos = 0;
    const len = src.length;

    const parseAddSub = () => {
      let left = parseMulDiv();
      while (pos < len && (src[pos] === '+' || src[pos] === '-')) {
        const op = src[pos++];
        const right = parseMulDiv();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = () => {
      let left = parseUnary();
      while (pos < len && (src[pos] === '*' || src[pos] === '/')) {
        const op = src[pos++];
        const right = parseUnary();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    };

    const parseUnary = () => {
      if (src[pos] === '+') { pos++; return parseUnary(); }
      if (src[pos] === '-') { pos++; return -parseUnary(); }
      return parsePower();
    };

    const parsePower = () => {
      let base = parsePrimary();
      if (pos < len && src[pos] === '^') {
        pos++;
        const exp = parseUnary();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parsePrimary = () => {
      if (pos >= len) return NaN;
      if (src[pos] === '(') {
        pos++;
        const val = parseAddSub();
        if (src[pos] !== ')') return NaN;
        pos++;
        return val;
      }
      const fnM = src.slice(pos).match(/^(sqrt|sin|cos|tan|abs|pow|log|exp)\(/);
      if (fnM) {
        const fnName = fnM[1];
        pos += fnM[0].length;
        const args = [parseAddSub()];
        while (pos < len && src[pos] === ',') {
          pos++;
          args.push(parseAddSub());
        }
        if (src[pos] !== ')') return NaN;
        pos++;
        if (fnName === 'sqrt') return Math.sqrt(args[0]);
        if (fnName === 'sin') return Math.sin(args[0]);
        if (fnName === 'cos') return Math.cos(args[0]);
        if (fnName === 'tan') return Math.tan(args[0]);
        if (fnName === 'abs') return Math.abs(args[0]);
        if (fnName === 'pow') return Math.pow(args[0], args[1]);
        if (fnName === 'log') return Math.log(args[0]);
        if (fnName === 'exp') return Math.exp(args[0]);
        return NaN;
      }
      const numM = src.slice(pos).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (numM) {
        pos += numM[0].length;
        return parseFloat(numM[0]);
      }
      return NaN;
    };

    const val = parseAddSub();
    if (pos !== len || !Number.isFinite(val)) return NaN;
    return val;
  }

  function parseMathNumber(raw) {
    if (typeof raw === 'number') return raw;
    let s = normalizeLatexText(raw)
      .replace(/\$/g, '')
      .replace(/\\degree|\^\s*\{\s*\\circ\s*\}|\^\s*\\circ|°/g, '')
      .trim();
    if (!s) return NaN;
    // Mixed number e.g. `2 \frac{2}{3}` or `-1 \frac{1}{2}`
    const mixM = s.match(/^([+-]?\d+)\s+\\frac\{(\d+)\}\{(\d+)\}$/);
    if (mixM) {
      const whole = parseInt(mixM[1], 10);
      const frac = parseInt(mixM[2], 10) / parseInt(mixM[3], 10);
      return whole < 0 || s.startsWith('-') ? -(Math.abs(whole) + frac) : whole + frac;
    }
    // Single fraction `\frac{a}{b}` or `-\frac{a}{b}` or `\frac13`
    const fM = s.match(/^([+-])?\s*\\frac(?:\{([^}]+)\}\{([^}]+)\}|(\d)(\d))$/);
    if (fM) {
      const num = fM[2] !== undefined ? parseMathNumber(fM[2]) : Number(fM[4]);
      const den = fM[3] !== undefined ? parseMathNumber(fM[3]) : Number(fM[5]);
      if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
        return (fM[1] === '-' ? -1 : 1) * (num / den);
      }
    }
    return evalNumericExpr(s);
  }

  function evalNumericExpr(rawExpr, vars = {}) {
    if (!rawExpr) return NaN;
    let s = normalizeLatexText(rawExpr)
      .replace(/\$/g, '')
      .replace(/\\degree|\^\s*\{\s*\\circ\s*\}|\^\s*\\circ|°/g, 'deg')
      .trim();
    if (!s) return NaN;
    // Expand combinatorics A_n^k and C_n^k BEFORE `\frac{A}{B}` so `\frac{1}{C_{12}^{2}}` has no inner `{}`!
    s = s.replace(/(?<![a-zA-Z])A\s*_\s*\{?\s*(\d+)\s*\}?\s*\^\s*\{?\s*(\d+)\s*\}?/g, (_, n, k) => String(Number(permBig(Number(n), Number(k)))));
    s = s.replace(/(?<![a-zA-Z])C\s*_\s*\{?\s*(\d+)\s*\}?\s*\^\s*\{?\s*(\d+)\s*\}?/g, (_, n, k) => String(Number(combBig(Number(n), Number(k)))));
    // Handle compact \frac13 -> \frac{1}{3}
    s = s.replace(/\\frac(\d)(\d)/g, '\\frac{$1}{$2}');
    // Interleaved replacement of nested `\frac{A}{B}` and `\sqrt{A}` (handles `\frac{1}{\sqrt{x-3}}` AND `\sqrt{\frac{x}{2}}`!)
    s = s.replace(/\\sqrt(\d)(?!\d)/g, 'Math.sqrt($1)');
    for (let iter = 0; iter < 6 && (s.includes('\\frac') || s.includes('\\sqrt')); iter++) {
      s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'Math.sqrt($1)');
      s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    }
    // Mixed numbers like `2 ((2)/(3))` -> `(2+(2)/(3))`
    s = s.replace(/(^|[+\-*/(\s])(\d+)\s+\(\((\d+)\)\/\((\d+)\)\)/g, '$1($2+($3)/($4))');
    s = s.replace(/(\d+)!/g, (_, n) => String(Number(factorialBig(Number(n)))));
    // Trig with degrees or radians (do not match unmatched trailing `)`, and never double-prefix `Math.`)
    s = s.replace(/(?:\\(sin|cos|tan)|(?<![a-zA-Z.])(sin|cos|tan))\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*deg\s*\)/gi, (_, f1, f2, ang) => `Math.${(f1 || f2).toLowerCase()}((${ang})*Math.PI/180)`);
    s = s.replace(/(?:\\(sin|cos|tan)|(?<![a-zA-Z.])(sin|cos|tan))\s+([+-]?\d+(?:\.\d+)?)\s*deg\b/gi, (_, f1, f2, ang) => `Math.${(f1 || f2).toLowerCase()}((${ang})*Math.PI/180)`);
    s = s.replace(/(?:\\(sin|cos|tan)|(?<![a-zA-Z.])(sin|cos|tan))\s*\(/gi, (_, f1, f2) => `Math.${(f1 || f2).toLowerCase()}(`);
    s = s.replace(/\\pi\b/g, 'Math.PI');
    s = s.replace(/deg/g, '');
    // Replace braces { } with ( )
    s = s.replace(/\{/g, '(').replace(/\}/g, ')');
    // Insert implicit multiplication BEFORE variable substitution so `3x - 2y` becomes `3*x - 2*y`!
    s = s.replace(/(\d|\))\s*(\(|Math\.)/g, '$1*$2');
    s = s.replace(/(\d)\s*([a-zA-Z])/g, (m, d, ch, off, full) => {
      // Preserve scientific notation like 1e-5
      if ((ch === 'e' || ch === 'E') && /^[+-]?\d/.test(full.slice(off + 2))) return m;
      return `${d}*${ch}`;
    });
    // Substitute variables cleanly
    for (const [k, v] of Object.entries(vars || {})) {
      if (!Number.isFinite(v)) continue;
      const re = new RegExp(`(?<![a-zA-Z_.])${k}(?![a-zA-Z0-9_])`, 'g');
      s = s.replace(re, `(${v})`);
    }
    // Second implicit-mul pass for `)(` and `2(` produced by substitution
    s = s.replace(/(\d|\))\s*(\(|Math\.)/g, '$1*$2');
    // Evaluate purely with CSP-safe recursive descent parser (zero Function/eval!)
    return evalSafeArithmetic(s);
  }

  function makeNumericPlan(valStr, steps = [], extra = {}) {
    const clean = String(valStr).trim();
    const ks = root.KAVSolver?.latexToKeystrokes ? root.KAVSolver.latexToKeystrokes(clean) : [];
    return {
      ok: true,
      action: 'input',
      latex: clean,
      plainNumeric: clean,
      keystrokes: ks,
      steps: Array.isArray(steps) ? steps : [String(steps || '')],
      ...extra
    };
  }

  function makeExprPlan(latex, steps = [], extra = {}) {
    const clean = String(latex).trim();
    const ks = root.KAVSolver?.latexToKeystrokes ? root.KAVSolver.latexToKeystrokes(clean) : [];
    return {
      ok: true,
      action: 'input',
      latex: clean,
      keystrokes: ks,
      steps: Array.isArray(steps) ? steps : [String(steps || '')],
      ...extra
    };
  }

  function makeRadioPlan(choiceIndex, choices, steps = []) {
    const ch = choices?.[choiceIndex];
    return {
      ok: true,
      action: 'radio',
      choiceIndex,
      optionText: ch?.text || ch?.content || '',
      steps: Array.isArray(steps) ? steps : [String(steps || '')]
    };
  }

  function makeMultiRadioPlan(choiceIndices, choices, steps = []) {
    const sorted = Array.from(new Set(choiceIndices.filter((i) => Number.isInteger(i) && i >= 0 && i < (choices?.length || 0)))).sort((a, b) => a - b);
    return {
      ok: sorted.length > 0,
      action: 'multi_radio',
      choiceIndices: sorted,
      steps: Array.isArray(steps) ? steps : [String(steps || '')]
    };
  }

  function getStemText(info) {
    const raw = String(info?.rawQuestionContent || '').trim();
    if (raw) {
      const stripped = raw.replace(/\[\[☃[^\]]*\]\]/g, '').trim();
      if (stripped.length >= 4) return raw;
    }
    const plain = String(info?.plainText || '')
      .split(/\n(?:Hãy chọn 1 đáp án:|Chọn tất cả đáp án đúng:|Hint #1\b|Gợi ý #1\b)/i)[0]
      .replace(/^Câu hỏi\s*/i, '')
      .trim();
    return raw || plain;
  }

  function getAllAlts(info) {
    const out = [];
    for (const a of info?.graphAlts || []) if (a) out.push(String(a));
    for (const m of String(info?.rawQuestionContent || '').matchAll(/!\[([^\]]{6,})\]\([^)]+\)/g)) {
      if (!out.includes(m[1])) out.push(m[1]);
    }
    return out;
  }

  function detectRoundDecimals(text) {
    const t = String(text || '').toLowerCase();
    if (/hàng đơn vị|số nguyên gần nhất|nearest whole|nearest integer|nearest degree/.test(t)) return 0;
    if (/hàng phần mười|chữ số thập phân thứ nhất|nearest tenth/.test(t)) return 1;
    if (/hàng phần trăm|hai chữ số thập phân|nearest hundredth/.test(t)) return 2;
    if (/hàng phần nghìn|ba chữ số thập phân|nearest thousandth/.test(t)) return 3;
    return null;
  }

  // =========================================================================
  // 2. English Word-Number & Graphie Alt Parser (points, dotplots, bars, circles, triangles)
  // =========================================================================
  const WORD_NUMS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100
  };

  function parseEnglishSpokenNumber(str) {
    let s = String(str || '').trim().toLowerCase().replace(/-/g, ' ');
    if (!s) return NaN;
    if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) return Number(s);
    let neg = false;
    if (/^(?:negative|minus)\s+/.test(s)) {
      neg = true;
      s = s.replace(/^(?:negative|minus)\s+/, '').trim();
    }
    if (/^\d+(?:\.\d+)?$/.test(s)) return neg ? -Number(s) : Number(s);
    // Handle `one point five`, `two and one half`, `one half`
    if (s.includes(' point ')) {
      const [intW, decW] = s.split(' point ');
      const iv = parseEnglishSpokenNumber(intW);
      const decTokens = decW.trim().split(/\s+/).map((w) => (w in WORD_NUMS ? WORD_NUMS[w] : Number(w)));
      if (Number.isFinite(iv) && decTokens.every((d) => Number.isFinite(d) && d >= 0 && d <= 9)) {
        const decVal = Number('0.' + decTokens.join(''));
        const abs = Math.abs(iv) + decVal;
        return neg || iv < 0 ? -abs : abs;
      }
    }
    if (/\band\s+(?:a\s+|one\s+)?half\b/.test(s)) {
      const base = parseEnglishSpokenNumber(s.replace(/\band\s+(?:a\s+|one\s+)?half\b/, '').trim());
      if (Number.isFinite(base)) return neg ? -(Math.abs(base) + 0.5) : base + 0.5;
    }
    if (/^(?:a\s+|one\s+)?half$/.test(s)) return neg ? -0.5 : 0.5;
    if (/^(?:a\s+|one\s+)?quarter$/.test(s)) return neg ? -0.25 : 0.25;
    const words = s.split(/\s+/).filter(Boolean);
    let total = 0;
    let cur = 0;
    let matchedAny = false;
    for (const w of words) {
      if (w in WORD_NUMS) {
        matchedAny = true;
        const v = WORD_NUMS[w];
        if (v === 100) cur = (cur || 1) * 100;
        else cur += v;
      } else if (/^\d+(?:\.\d+)?$/.test(w)) {
        matchedAny = true;
        cur += Number(w);
      } else {
        return NaN;
      }
    }
    total += cur;
    if (!matchedAny) return NaN;
    return neg ? -total : total;
  }

  function extractSpokenPointsFromAlt(alt) {
    const pts = [];
    const s = String(alt || '');
    // Numeric pairs like (-7, 2) or (3, 0)
    for (const m of s.matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)) {
      pts.push([Number(m[1]), Number(m[2])]);
    }
    if (pts.length > 0) return pts;
    // Spoken pairs like "negative one, two and three, zero" or "zero, three" or "negative one point five, three"
    // Never let bare "point" (e.g. "plotted point zero") or bare "and" (e.g. "two and four, six") join tokens!
    const singleNumWord = '(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|half|quarter|\\d+(?:\\.\\d+)?)';
    const numWordPat = `(?:(?:negative|minus)\\s+)?${singleNumWord}(?:[\\s-]+(?:point\\s+${singleNumWord}|and\\s+(?:a\\s+|one\\s+)?(?:half|quarter)|${singleNumWord}))*`;
    const pairRe = new RegExp(`(${numWordPat}),\\s*(${numWordPat})`, 'gi');
    for (const m of s.matchAll(pairRe)) {
      const a = parseEnglishSpokenNumber(m[1].replace(/\band\s*$/i, '').trim());
      const b = parseEnglishSpokenNumber(m[2].replace(/\band\s*$/i, '').trim());
      if (Number.isFinite(a) && Number.isFinite(b)) pts.push([a, b]);
    }
    return pts;
  }

  function extractDotPlotFromAlt(alt) {
    const s = String(alt || '');
    if (!/dot plot|biểu đồ chấm|dots? (?:are )?plotted|number of dots|has \d+ dots?|above \d/i.test(s)) return null;
    const afterColon = s.includes(':') ? s.split(':').slice(1).join(':') : s;
    const data = [];
    // Pattern 1: "1 has 3 dots" / "value 1: 3 dots" / "1: 3 dots"
    for (const m of afterColon.matchAll(/([+-]?\d+(?:\.\d+)?)\s*(?:has|có|with|:)\s*(\d+)\s*(?:dots?|chấm)/gi)) {
      const val = Number(m[1]);
      const cnt = parseInt(m[2], 10);
      if (Number.isFinite(val) && cnt > 0 && cnt <= 200) {
        for (let i = 0; i < cnt; i++) data.push(val);
      }
    }
    if (data.length > 0) return data;
    // Pattern 1b: "Above 2 there are 3 dots" / "Trên 2 có 3 chấm"
    for (const m of s.matchAll(/(?:above|at|trên|tại)\s+([+-]?\d+(?:\.\d+)?)\s*,?\s*(?:there\s+(?:is|are)|có)\s+(\d+)\s*(?:dots?|chấm)/gi)) {
      const val = Number(m[1]);
      const cnt = parseInt(m[2], 10);
      if (Number.isFinite(val) && cnt > 0 && cnt <= 200) {
        for (let i = 0; i < cnt; i++) data.push(val);
      }
    }
    if (data.length > 0) return data;
    // Pattern 2: "1, 3; 2, 4"
    for (const m of afterColon.matchAll(/([+-]?\d+(?:\.\d+)?)\s*,\s*(\d+)/g)) {
      const val = Number(m[1]);
      const cnt = parseInt(m[2], 10);
      if (Number.isFinite(val) && cnt > 0 && cnt <= 200) {
        for (let i = 0; i < cnt; i++) data.push(val);
      }
    }
    return data.length > 0 ? data : null;
  }

  function extractBarChartFromAlt(alt) {
    const s = String(alt || '');
    if (!/bar graph|bar chart|biểu đồ cột/i.test(s)) return null;
    const afterColon = s.split(':').slice(1).join(':');
    const entries = [];
    for (const seg of afterColon.split(';')) {
      const parts = seg.split(',').map((p) => p.trim()).filter(Boolean);
      if (parts.length < 2) continue;
      const label = parts.slice(0, -1).join(', ');
      const rawVal = parts[parts.length - 1].replace(/\.$/, '').trim();
      const missing = /không xác định|unknown|missing|\?/i.test(rawVal);
      const val = missing ? null : parseMathNumber(rawVal);
      if (missing || Number.isFinite(val)) {
        entries.push({ label, val, missing });
      }
    }
    return entries.length > 0 ? entries : null;
  }

  function extractHistogramFromAlt(alt) {
    const s = String(alt || '');
    if (!/histogram|biểu đồ tần số/i.test(s)) return null;
    const bins = [];
    for (const m of s.matchAll(/From\s+([+-]?\d+(?:\.\d+)?)\s+to\s+([+-]?\d+(?:\.\d+)?)\s*,\s*(\d+)/gi)) {
      bins.push({ lo: Number(m[1]), hi: Number(m[2]), count: parseInt(m[3], 10) });
    }
    return bins.length > 0 ? bins : null;
  }

  function extractMarkdownTable(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.includes('|'));
    if (lines.length < 2) return null;
    const rows = [];
    for (const line of lines) {
      if (/^\|?[\s|:-]+\|?$/.test(line)) continue;
      const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.length >= 2) rows.push(cells);
    }
    return rows.length >= 2 ? rows : null;
  }

  // =========================================================================
  // 3. CHAPTER 1: Mệnh đề và Tập hợp (8 exercises)
  // =========================================================================
  function parseRealInterval(str) {
    const s = normalizeLatexText(str).replace(/\$/g, '').trim();
    // Standard bracket interval: [-3; 6], (-2; 5), (-\infty; 4], [1; +\infty)
    const brM = s.match(/([\[\(\]])\s*([+-]?(?:Infinity|\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*[;,]\s*([+-]?(?:Infinity|\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*([\]\)\[])/);
    if (brM) {
      const loInc = brM[1] === '[';
      const hiInc = brM[4] === ']';
      const lo = /Infinity/i.test(brM[2]) ? (brM[2].includes('-') ? -Infinity : Infinity) : parseMathNumber(brM[2]);
      const hi = /Infinity/i.test(brM[3]) ? (brM[3].includes('-') ? -Infinity : Infinity) : parseMathNumber(brM[3]);
      if (Number.isFinite(lo) || lo === -Infinity) {
        if (Number.isFinite(hi) || hi === Infinity) {
          return { lo, hi, loInc, hiInc };
        }
      }
    }
    // Inequality form: a < x <= b or b >= x > a
    const dblM = s.match(/([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*(<=|<)\s*[a-zA-Z]\s*(<=|<)\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/);
    if (dblM) {
      const lo = parseMathNumber(dblM[1]);
      const hi = parseMathNumber(dblM[4]);
      return { lo, hi, loInc: dblM[2] === '<=', hiInc: dblM[3] === '<=' };
    }
    const dblRevM = s.match(/([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*(>=|>)\s*[a-zA-Z]\s*(>=|>)\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/);
    if (dblRevM) {
      const hi = parseMathNumber(dblRevM[1]);
      const lo = parseMathNumber(dblRevM[4]);
      return { lo, hi, loInc: dblRevM[3] === '>=', hiInc: dblRevM[2] === '>=' };
    }
    // Single inequality: x >= a, x > a, x <= b, x < b OR a <= x, a < x, b >= x, b > x
    const sinM = s.match(/(?<![a-zA-Z])[a-zA-Z](?![a-zA-Z])\s*(<=|>=|<|>)\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/);
    if (sinM) {
      const v = parseMathNumber(sinM[2]);
      if (sinM[1] === '>=') return { lo: v, hi: Infinity, loInc: true, hiInc: false };
      if (sinM[1] === '>') return { lo: v, hi: Infinity, loInc: false, hiInc: false };
      if (sinM[1] === '<=') return { lo: -Infinity, hi: v, loInc: false, hiInc: true };
      if (sinM[1] === '<') return { lo: -Infinity, hi: v, loInc: false, hiInc: false };
    }
    const sinRevM = s.match(/([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*(<=|>=|<|>)\s*(?<![a-zA-Z])[a-zA-Z](?![a-zA-Z])/);
    if (sinRevM) {
      const v = parseMathNumber(sinRevM[1]);
      if (sinRevM[2] === '<=') return { lo: v, hi: Infinity, loInc: true, hiInc: false };
      if (sinRevM[2] === '<') return { lo: v, hi: Infinity, loInc: false, hiInc: false };
      if (sinRevM[2] === '>=') return { lo: -Infinity, hi: v, loInc: false, hiInc: true };
      if (sinRevM[2] === '>') return { lo: -Infinity, hi: v, loInc: false, hiInc: false };
    }
    return null;
  }

  function inInterval(x, iv) {
    if (!iv || !Number.isFinite(x)) return false;
    const okLo = iv.loInc ? x >= iv.lo - 1e-9 : x > iv.lo + 1e-9;
    const okHi = iv.hiInc ? x <= iv.hi + 1e-9 : x < iv.hi - 1e-9;
    return okLo && okHi;
  }

  function boundEq(a, b, tol = 1e-7) {
    if (a === b) return true; // Handles -Infinity === -Infinity and Infinity === Infinity!
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < tol;
  }

  function intervalsEqual(a, b, tol = 1e-7) {
    if (!a || !b) return false;
    return boundEq(a.lo, b.lo, tol) && boundEq(a.hi, b.hi, tol) &&
      (a.lo === -Infinity || a.loInc === b.loInc) &&
      (a.hi === Infinity || a.hiInc === b.hiInc);
  }

  function parseExplicitFiniteSet(str) {
    // Unwrap `\text{...}` / `\mathrm{...}` first so `$\text{\{121; 144; 169\}}$` becomes `\{121; 144; 169\}`!
    const pre = normalizeUnicodeMathLetters(str)
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\u00A0/g, ' ')
      .replace(/\u2212|\u2013|\u2014/g, '-')
      .replace(/\\(?:text|mathrm|mathbf)\s*\{((?:[^{}]|\\\{|\\\})*)\}/g, '$1')
      .replace(/\\(?:displaystyle|left|right|Large|large|small|footnotesize|normalsize)\b/g, '')
      .replace(/~/g, ' ')
      .replace(/\$/g, '')
      .replace(/\{,\}/g, '.');
    if (/\\\{\s*\\\}|\{\s*\}/.test(pre) && !/\|/.test(pre)) return [];
    // Set-builder notation `{x | ...}` is NOT an explicit finite list
    if (pre.includes('|')) return null;
    const m = pre.match(/\\\{([\s\S]*?)\\\}/) || pre.match(/\{([^}|]+)\}/);
    if (!m) return null;
    const inner = m[1].replace(/\\+$/, '').trim();
    if (!inner) return [];
    if (/[a-zA-ZÀ-ỹ]{4,}/.test(inner)) return null;
    const sep = inner.includes(';') ? ';' : ',';
    const elems = inner.split(sep).map((e) => normalizeLatexText(e.trim())).filter(Boolean);
    if (elems.length === 0) return [];
    const nums = elems.map(parseMathNumber);
    if (nums.every(Number.isFinite)) return Array.from(new Set(nums)).sort((a, b) => a - b);
    // Reject multi-word Vietnamese prose inside `{ ... }` (e.g. `{ là số thực }`)
    if (elems.some((e) => e.split(/\s+/).length >= 3)) return null;
    return Array.from(new Set(elems)).sort();
  }

  function classifySemanticSet(desc) {
    const d = String(desc || '').toLowerCase().normalize('NFC');
    // Geometry hierarchy (higher = broader)
    if (/hình vuông/.test(d)) return { family: 'geom', kind: 'square' };
    if (/hình chữ nhật/.test(d)) return { family: 'geom', kind: 'rect' };
    if (/hình thoi/.test(d)) return { family: 'geom', kind: 'rhombus' };
    if (/hình bình hành/.test(d)) return { family: 'geom', kind: 'parallelogram' };
    if (/hình thang/.test(d)) return { family: 'geom', kind: 'trapezoid' };
    if (/hình tứ giác|tứ giác/.test(d)) return { family: 'geom', kind: 'quad' };
    if (/tam giác đều/.test(d)) return { family: 'tri', kind: 'equilateral' };
    if (/tam giác cân/.test(d)) return { family: 'tri', kind: 'isosceles' };
    if (/tam giác vuông/.test(d)) return { family: 'tri', kind: 'right' };
    if (/tam giác/.test(d)) return { family: 'tri', kind: 'triangle' };
    // Number systems (check `số vô tỉ` / `số hữu tỉ` / `số thực` BEFORE `hợp số`, since `tập hợp số ...` contains substring `hợp số`!)
    if (/số vô tỉ/.test(d)) return { family: 'num', kind: 'irrational' };
    if (/số hữu tỉ|\\mathbb\{q\}|\\text\s*q\b/.test(d)) return { family: 'num', kind: 'rational' };
    if (/số thực|\\mathbb\{r\}|\\r\b/.test(d)) return { family: 'num', kind: 'real' };
    if (/số nguyên tố/.test(d)) return { family: 'num', kind: 'prime' };
    if (/(?<!tập\s+)hợp số/.test(d)) return { family: 'num', kind: 'composite' };
    if (/(?:số tự nhiên|số nguyên dương).*lẻ|số lẻ/.test(d)) return { family: 'num', kind: 'odd_nat' };
    if (/(?:số tự nhiên|số nguyên dương).*chẵn|số chẵn/.test(d)) return { family: 'num', kind: 'even_nat' };
    if (/số nguyên âm/.test(d)) return { family: 'num', kind: 'neg_int' };
    if (/số nguyên dương/.test(d)) return { family: 'num', kind: 'pos_int' };
    if (/số tự nhiên|\\mathbb\{n\}|\bn\b/.test(d) && !/nguyên/.test(d)) return { family: 'num', kind: 'nat' };
    if (/số nguyên|\\mathbb\{z\}/.test(d)) return { family: 'num', kind: 'int' };
    // Divisibility: bội của k / chia hết cho k
    const mulM = d.match(/(?:bội của|chia hết cho)\s*(\d+)/);
    if (mulM) return { family: 'mult', k: parseInt(mulM[1], 10) };
    const divM = d.match(/ước (?:nguyên dương )?của\s*(\d+)/);
    if (divM) return { family: 'div', k: parseInt(divM[1], 10) };
    return null;
  }

  function isSemanticSubset(a, b) {
    if (!a || !b) return null;
    if (a.family === b.family && a.kind === b.kind && a.k === b.k) return true;
    if (a.family === 'geom' && b.family === 'geom') {
      const parents = {
        square: ['rect', 'rhombus', 'parallelogram', 'trapezoid', 'quad'],
        rect: ['parallelogram', 'trapezoid', 'quad'],
        rhombus: ['parallelogram', 'trapezoid', 'quad'],
        parallelogram: ['trapezoid', 'quad'],
        trapezoid: ['quad'],
        quad: []
      };
      return (parents[a.kind] || []).includes(b.kind);
    }
    if (a.family === 'tri' && b.family === 'tri') {
      const parents = { equilateral: ['isosceles', 'triangle'], isosceles: ['triangle'], right: ['triangle'], triangle: [] };
      return (parents[a.kind] || []).includes(b.kind);
    }
    if (a.family === 'num' && b.family === 'num') {
      const parents = {
        prime: ['pos_int', 'nat', 'int', 'rational', 'real'],
        composite: ['pos_int', 'nat', 'int', 'rational', 'real'],
        odd_nat: ['nat', 'int', 'rational', 'real'],
        even_nat: ['nat', 'int', 'rational', 'real'],
        pos_int: ['nat', 'int', 'rational', 'real'],
        neg_int: ['int', 'rational', 'real'],
        nat: ['int', 'rational', 'real'],
        int: ['rational', 'real'],
        rational: ['real'],
        irrational: ['real'],
        real: []
      };
      return (parents[a.kind] || []).includes(b.kind);
    }
    if (a.family === 'mult' && b.family === 'mult') return a.k % b.k === 0;
    if (a.family === 'div' && b.family === 'div') return b.k % a.k === 0;
    return false;
  }

  function solveIntervalsAsSubsets(info) {
    const stem = getStemText(info);
    const iv = parseRealInterval(stem);
    const choices = info?.choices || [];
    if (!iv || choices.length < 2) return null;

    // Interval conversion from set-builder `{x | a < x <= b}` -> choices `(a; b]`, `[a; b]`, etc.
    const asStandaloneInterval = (str) => {
      const s = String(str || '').replace(/\$/g, '').trim();
      if (!s || /\\(?:in|notin)\b/i.test(s)) return null;
      return parseRealInterval(s);
    };
    if (/dưới dạng khoảng|đoạn hoặc nửa khoảng|viết tập hợp trên/i.test(stem) || choices.every((c) => asStandaloneInterval(c.content || c.latex || c.text || ''))) {
      const hitIv = choices.findIndex((ch) => {
        const civ = asStandaloneInterval(ch.content || ch.latex || ch.text || '');
        return intervalsEqual(civ, iv);
      });
      if (hitIv !== -1) {
        return makeRadioPlan(hitIv, choices, [`Biểu diễn khoảng/đoạn: ${iv.loInc ? '[' : '('}${iv.lo}; ${iv.hi}${iv.hiInc ? ']' : ')'}.`]);
      }
    }

    const wantNotIn = /không thuộc/i.test(stem);
    const indices = [];
    choices.forEach((ch, idx) => {
      const rawC = ch.content || ch.latex || ch.text || '';
      // Statement choices like `$-3 \in [-3; 4]$` or `$4 \notin [-3; 4]$`
      const memM = normalizeLatexText(rawC).replace(/\$/g, '').match(/([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\\(in|notin)\s*([\[\(].+[\]\)])/);
      if (memM) {
        const xv = parseMathNumber(memM[1]);
        const civ = parseRealInterval(memM[3]) || iv;
        const belongs = Number.isFinite(xv) && inInterval(xv, civ);
        if (memM[2] === 'in' ? belongs : !belongs) indices.push(idx);
        return;
      }
      const v = parseMathNumber(rawC);
      if (Number.isFinite(v) && (wantNotIn ? !inInterval(v, iv) : inInterval(v, iv))) indices.push(idx);
    });
    if (info.multipleSelect) {
      return indices.length > 0
        ? makeMultiRadioPlan(indices, choices, [`Khoảng/đoạn đã cho: ${iv.loInc ? '[' : '('}${iv.lo}; ${iv.hi}${iv.hiInc ? ']' : ')'} → chọn các khẳng định/giá trị ${wantNotIn ? 'không thuộc' : 'đúng'}.`])
        : null;
    }
    return indices.length === 1
      ? makeRadioPlan(indices[0], choices, [`Khẳng định/giá trị khớp khoảng đã cho là đáp án ${String.fromCharCode(65 + indices[0])}.`])
      : null;
  }

  function extractTwoNamedSets(stem) {
    const out = {};
    const clean = String(stem || '')
      .replace(/\\begin\{align\*?\}|\\end\{align\*?\}/g, '\n')
      .replace(/\\(?:text|mathrm)\s*\{((?:\\\{|\\\}|[^{}])*)\}/g, '$1');
    const assignRe = /(?:^|[\s\n\\$,])([A-Z])\s*&?=\s*(\\?\{)/g;
    let am;
    while ((am = assignRe.exec(clean)) !== null) {
      const name = am[1];
      let i = am.index + am[0].length;
      let depth = 1;
      let body = '';
      while (i < clean.length && depth > 0) {
        if (clean[i] === '\\' && (clean[i + 1] === '{' || clean[i + 1] === '}')) {
          if (clean[i + 1] === '{') depth++;
          else depth--;
          if (depth === 0) { i += 2; break; }
          body += clean.slice(i, i + 2);
          i += 2;
        } else {
          if (clean[i] === '{') depth++;
          else if (clean[i] === '}') depth--;
          if (depth === 0) { i++; break; }
          body += clean[i];
          i++;
        }
      }
      if (depth === 0) {
        out[name] = `{${body}}`;
        assignRe.lastIndex = i;
      }
    }
    // Also extract named interval sets like `A = (-2; 5]`, `B = [1; +\infty)`, `C = \emptyset` (non-greedy!)
    const cleanIv = clean.replace(/\$/g, '');
    for (const im of cleanIv.matchAll(/(?:^|[\s\n,;])([A-Z])\s*&?=\s*([\[\(][^\]\)\n]{1,40}?[\]\)])/g)) {
      if (!(im[1] in out) && parseRealInterval(im[2])) out[im[1]] = im[2].trim();
    }
    for (const em of cleanIv.matchAll(/(?:^|[\s\n,;])([A-Z])\s*&?=\s*(\\emptyset|\{\s*\})/g)) {
      if (!(em[1] in out)) out[em[1]] = '{}';
    }
    // Also check prose: "Cho \R là tập hợp số thực và \text Q là tập hợp số hữu tỉ"
    if (/\\R\b.*số thực|số thực.*\\R\b|\\mathbb\{R\}/i.test(stem)) out.R = 'số thực';
    if (/(?:\\text\s*Q|\\mathbb\{Q\}|\bQ\b).*số hữu tỉ/i.test(stem)) out.Q = 'số hữu tỉ';
    if (/(?:\\text\s*Z|\\mathbb\{Z\}|\bZ\b).*số nguyên/i.test(stem)) out.Z = 'số nguyên';
    if (/(?:\\text\s*N|\\mathbb\{N\}|\bN\b).*số tự nhiên/i.test(stem)) out.N = 'số tự nhiên';
    return out;
  }

  function solveSetOperationGeneric(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const vg = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
    if (choices.length < 2) return null;

    // Shared recursive-descent set expression evaluator parameterized by universe/domain ops
    const toBoolExprToken = (exprStr) => String(exprStr || '')
      .replace(/~|\$|\*/g, ' ')
      .replace(/\\text\{([A-Z])\}/g, '$1')
      .replace(/=\s*\?/g, '')
      .replace(/\\text\{[^}]*\}/g, '')
      .replace(/\\mathbb\{([A-Z])\}/g, '$1')
      .replace(/\\R\b/g, 'R')
      .replace(/\\emptyset|\{\}|\\\{\\\}/g, '0')
      .replace(/\\cap/g, '&')
      .replace(/\\cup/g, '|')
      .replace(/\\setminus|\\\\|\\/g, '-')
      .replace(/\s+/g, '');

    const parseAndEvalSetAst = (rawExpr, valOfVar, emptyVal, opUnion, opInter, opDiff) => {
      const s = toBoolExprToken(rawExpr);
      if (!s || !/[A-Z0]/.test(s)) return null;
      let pos = 0;
      const parseExpr = () => {
        let left = parseTerm();
        while (pos < s.length && (s[pos] === '|' || s[pos] === '&' || s[pos] === '-')) {
          const op = s[pos++];
          const right = parseTerm();
          if (left === null || right === null) return null;
          left = op === '|' ? opUnion(left, right) : op === '&' ? opInter(left, right) : opDiff(left, right);
        }
        return left;
      };
      const parseTerm = () => {
        if (s[pos] === '(') {
          pos++;
          const v = parseExpr();
          if (s[pos] === ')') pos++;
          return v;
        }
        const ch = s[pos++];
        if (!ch) return null;
        if (ch === '0') return emptyVal;
        return valOfVar(ch);
      };
      const res = parseExpr();
      return pos === s.length ? res : null;
    };

    // Case 0: Venn Set Diagram (`vennSetDiagram`) questions (`Hỏi A ⊂ B không?` OR 2/3-set shaded Venn choices!)
    const venn = vg?.vennSetDiagram;
    if (venn && Array.isArray(venn.circles) && venn.circles.length >= 2) {
      const subVennM = stem.match(/([A-Z])\s*\\subset(?:eq)?\s*([A-Z])/);
      if (subVennM && choices.length === 2 && choices.some((c) => /^c[oó]$/i.test((c.text || '').trim()))) {
        const cA = venn.circles.find((c) => c.label === subVennM[1]);
        const cB = venn.circles.find((c) => c.label === subVennM[2]);
        if (cA && cB && Array.isArray(venn.existingMasks) && venn.existingMasks.length > 0) {
          const isSub = venn.existingMasks.every((m) => !(m & cA.bit) || (m & cB.bit));
          const idx = choices.findIndex((c) => (isSub ? /^c[oó]$/i : /^kh[oô]ng$/i).test((c.text || c.content || '').trim()));
          if (idx !== -1) return makeRadioPlan(idx, choices, [`Biểu đồ Venn: ${subVennM[1]} ${isSub ? '⊂' : '⊄'} ${subVennM[2]} → ${isSub ? 'Có' : 'Không'}.`]);
        }
      }
      const cleanStemVenn = stem.replace(/\$/g, '');
      const askVennM = cleanStemVenn.match(/(?:Tìm|Tính)\s+([^.\n?*]+?(?:\\cap|\\cup|\\setminus|\\|-)[^.\n?*]+?)(?=\*\*|\.|,|\?|$)/i) ||
        cleanStemVenn.match(/\*\*([^*]+(?:\\cap|\\cup|\\setminus|\\|-)[^*]+)\*\*/i);
      if (askVennM) {
        const univ = (venn.existingMasks || [0, 1, 2, 3, 4, 5, 6, 7]).reduce((acc, b) => acc | (1 << b), 0);
        const bitOf = (name) => {
          const circ = venn.circles.find((c) => c.label === name);
          if (!circ) return null;
          let mask = 0;
          for (const m of (venn.existingMasks || [])) if (m & circ.bit) mask |= (1 << m);
          return mask;
        };
        const targetMask = parseAndEvalSetAst(
          askVennM[1].replace(/^\s*(?:Tìm|Tính)\s+/i, ''),
          bitOf,
          0,
          (a, b) => (a | b) & univ,
          (a, b) => (a & b) & univ,
          (a, b) => (a & ~b) & univ
        );
        if (typeof targetMask === 'number') {
          if ((targetMask & univ) === 0) {
            const emptyIdx = choices.findIndex((ch) => /\\emptyset|\{\s*\}|rỗng/i.test(ch.content || ch.latex || ch.text || ''));
            if (emptyIdx !== -1) {
              return makeRadioPlan(emptyIdx, choices, [`Biểu đồ Venn: ${askVennM[1].trim()} = ∅ → đáp án ${String.fromCharCode(65 + emptyIdx)}.`]);
            }
          }
          const hitChoiceSvg = choices.findIndex((ch) => {
            const cv = ch.vectorGraph?.vennSetDiagram;
            if (!cv || !Array.isArray(cv.shadedMasks)) return false;
            const chMask = cv.shadedMasks.reduce((acc, m) => acc | (1 << m), 0);
            return (chMask & univ) === (targetMask & univ);
          });
          if (hitChoiceSvg !== -1) {
            return makeRadioPlan(hitChoiceSvg, choices, [`Đánh giá biểu đồ Venn cho ${askVennM[1].trim()} → khớp đáp án ${String.fromCharCode(65 + hitChoiceSvg)}.`]);
          }
        }
      }
      if (Array.isArray(venn.shadedMasks) && venn.shadedMasks.length > 0 && choices.some((c) => /\\cap|\\cup|\\setminus|-/.test(c.content || c.latex || ''))) {
        const univ = (venn.existingMasks || [0, 1, 2, 3, 4, 5, 6, 7]).reduce((acc, b) => acc | (1 << b), 0);
        const stemMask = venn.shadedMasks.reduce((acc, m) => acc | (1 << m), 0);
        const bitOf = (name) => {
          const circ = venn.circles.find((c) => c.label === name);
          if (!circ) return null;
          let mask = 0;
          for (const m of (venn.existingMasks || [])) if (m & circ.bit) mask |= (1 << m);
          return mask;
        };
        const hitExpr = choices.findIndex((ch) => {
          const cm = parseAndEvalSetAst(ch.content || ch.latex || ch.text || '', bitOf, 0, (a, b) => (a | b) & univ, (a, b) => (a & b) & univ, (a, b) => (a & ~b) & univ);
          return typeof cm === 'number' && (cm & univ) === (stemMask & univ);
        });
        if (hitExpr !== -1) return makeRadioPlan(hitExpr, choices, [`Biểu đồ Venn gạch chéo khớp biểu thức đáp án ${String.fromCharCode(65 + hitExpr)}.`]);
      }
    }

    // Case 1: Symbolic 2-set or 3-set Boolean algebra (`operations-on-sets-intermediate`):
    // Handles `**$(A \cap B) \cup C =~?$ **` AND `**$(A$ \ $B) \cap C =~?$**`!
    const cleanBoolStem = stem.replace(/~/g, ' ').replace(/\$/g, '');
    const askBoolM =
      cleanBoolStem.match(/\*\*([^*]+?(?:\\cap|\\cup|\\setminus|\\|-)[^*]+?)\s*=\s*\?\s*\*\*/i) ||
      cleanBoolStem.match(/(?:Tìm|Tính)\s+([^.\n?*]+?(?:\\cap|\\cup|\\setminus|\\|-)[^.\n?*]+?)(?=\s*=\s*\?|\*\*|\.|,|\?|$)/i) ||
      cleanBoolStem.match(/((?:\([^)]+\)|[A-Z])\s*(?:\\cap|\\cup|\\setminus|\\|-)\s*(?:\([^)]+\)|[A-Z])(?:\s*(?:\\cap|\\cup|\\setminus|\\|-)\s*(?:\([^)]+\)|[A-Z]))?)\s*=\s*\?/i);
    if (askBoolM && !/=\s*\\?\{/.test(stem) && choices.some((c) => /\\emptyset|\b[ABC]\b/.test(c.content || c.latex || c.text))) {
      let universe = 0xff;
      const bitMap = { A: 1, B: 2, C: 4 };
      // Check pairwise disjointness: "X và Y là hai tập hợp không giao nhau" or "X \cap Y = \emptyset"
      for (const dm of cleanBoolStem.matchAll(/\b([ABC])\s+và\s+([ABC])\s+là\s+hai\s+tập(?:\s+hợp)?\s+không\s+giao\s+nhau|\b([ABC])\s*\\cap\s*([ABC])\s*=\s*\\emptyset/gi)) {
        const b1 = bitMap[dm[1] || dm[3]], b2 = bitMap[dm[2] || dm[4]];
        if (b1 && b2) {
          for (let b = 0; b < 8; b++) if ((b & b1) && (b & b2)) universe &= ~(1 << b);
        }
      }
      // Check pairwise subset: "X \subset Y" or "X là tập hợp con của Y"
      for (const sm of cleanBoolStem.matchAll(/\b([ABC])\s*\\subset(?:eq)?\s*([ABC])\b|\b([ABC])\s+là\s+tập(?:\s+hợp)?\s+con\s+của\s+([ABC])\b/gi)) {
        const bSub = bitMap[sm[1] || sm[3]], bSup = bitMap[sm[2] || sm[4]];
        if (bSub && bSup) {
          for (let b = 0; b < 8; b++) if ((b & bSub) && !(b & bSup)) universe &= ~(1 << b);
        }
      }
      const varBits = { A: 0b10101010 & universe, B: 0b11001100 & universe, C: 0b11110000 & universe };
      const evalBool = (ex) => parseAndEvalSetAst(ex, (ch) => (varBits[ch] !== undefined ? varBits[ch] : null), 0, (a, b) => (a | b) & universe, (a, b) => (a & b) & universe, (a, b) => (a & ~b) & universe);
      const targetStr = (askBoolM[1] || askBoolM[0]).trim();
      const targetMask = evalBool(targetStr);
      if (typeof targetMask === 'number') {
        const hit = choices.findIndex((c) => evalBool(c.content || c.latex || c.text) === targetMask);
        if (hit !== -1) {
          return makeRadioPlan(hit, choices, [`Biểu diễn bảng chân trị tập hợp cho ${targetStr} → khớp đáp án ${String.fromCharCode(65 + hit)}.`]);
        }
      }
    }

    const sets = extractTwoNamedSets(stem);
    const keys = Object.keys(sets);

    // Case 2: Subset check (`A \subset B` -> Có / Không)
    const subM = stem.match(/([A-Z])\s*\\subset(?:eq)?\s*([A-Z])/);
    if (subM && choices.length === 2 && choices.some((c) => /^có$/i.test((c.text || '').trim()))) {
      const sA = sets[subM[1]], sB = sets[subM[2]];
      if (sA && sB) {
        let isSub = null;
        const fA = parseExplicitFiniteSet(sA), fB = parseExplicitFiniteSet(sB);
        if (fA && fB) {
          isSub = fA.every((e) => fB.includes(e));
        } else {
          const ivA = parseRealInterval(sA), ivB = parseRealInterval(sB);
          if (ivA && ivB) {
            const okLo = ivA.lo > ivB.lo + 1e-9 || (boundEq(ivA.lo, ivB.lo) && (!ivA.loInc || ivB.loInc));
            const okHi = ivA.hi < ivB.hi - 1e-9 || (boundEq(ivA.hi, ivB.hi) && (!ivA.hiInc || ivB.hiInc));
            isSub = okLo && okHi;
          } else {
            const semA = classifySemanticSet(sA), semB = classifySemanticSet(sB);
            isSub = isSemanticSubset(semA, semB);
          }
        }
        if (typeof isSub === 'boolean') {
          const idx = choices.findIndex((c) => (isSub ? /^có$/i : /^không$/i).test((c.text || c.content || '').trim()));
          if (idx !== -1) return makeRadioPlan(idx, choices, [`Kiểm tra ${subM[1]} ⊂ ${subM[2]} → ${isSub ? 'Có' : 'Không'}.`]);
        }
      }
    }

    // Case 2b: "Tập nào là tập hợp con của (tập) $A$?" (choices are finite sets)
    const whichSubM = stem.match(/tập(?:\s+hợp)?\s+nào[^.\n?]*tập(?:\s+hợp)?\s+con\s+của\s*(?:tập(?:\s+hợp)?\s*)?\$?([A-Z])\$?/i);
    if (whichSubM && sets[whichSubM[1]]) {
      const parentSet = parseExplicitFiniteSet(sets[whichSubM[1]]);
      if (parentSet) {
        const hits = [];
        choices.forEach((ch, idx) => {
          const rawC = ch.content || ch.latex || ch.text || '';
          if (/\\emptyset|\{\s*\}/.test(rawC)) { hits.push(idx); return; }
          const cf = parseExplicitFiniteSet(rawC);
          if (cf && cf.every((x) => parentSet.includes(x))) hits.push(idx);
        });
        if (hits.length > 0) {
          return info.multipleSelect
            ? makeMultiRadioPlan(hits, choices, [`Kiểm tra các tập hợp con của ${whichSubM[1]}.`])
            : makeRadioPlan(hits[0], choices, [`Tập hợp con của ${whichSubM[1]} → đáp án ${String.fromCharCode(65 + hits[0])}.`]);
        }
      }
    }

    // Case 2b-2: Count number of subsets of a finite set A ("Có bao nhiêu tập hợp con của A?")
    if (/bao nhiêu tập(?:\s+hợp)?\s+con/i.test(stem) && keys.length >= 1) {
      const fs = parseExplicitFiniteSet(sets[keys[0]]);
      if (fs) {
        let cnt = Math.pow(2, fs.length);
        if (/khác rỗng|thực sự/i.test(stem)) cnt -= 1;
        if (/khác rỗng.*thực sự|thực sự.*khác rỗng/i.test(stem)) cnt -= 1;
        const hit = choices.findIndex((c) => Math.abs(parseMathNumber(c.content || c.latex || c.text || '') - cnt) < 1e-6);
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Tập có ${fs.length} phần tử → số tập con = ${cnt}.`]);
      }
    }

    // Case 2b-3: Membership & subset statement verification (`basic_set_notation`: "Khẳng định nào đúng/sai?" with `x \in A`, `x \notin A`, `A \subset B`)
    if (keys.length >= 1 && choices.some((c) => /\\(?:in|notin|subset|subseteq|nsubseteq)\b/.test(c.content || c.latex || ''))) {
      const wantFalse = /khẳng định nào.*sai|mệnh đề nào.*sai|không đúng/i.test(stem);
      const evalStmt = (rawC) => {
        const s = normalizeLatexText(rawC).replace(/\$/g, '').trim();
        const memM = s.match(/^([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\\(in|notin)\s*([A-Z])$/);
        if (memM && sets[memM[3]]) {
          const val = parseMathNumber(memM[1]);
          const fs = parseExplicitFiniteSet(sets[memM[3]]);
          const iv = !fs ? parseRealInterval(sets[memM[3]]) : null;
          if (fs) {
            const has = fs.some((e) => (typeof e === 'number' ? Math.abs(e - val) < 1e-7 : e === memM[1]));
            return memM[2] === 'in' ? has : !has;
          }
          if (iv && Number.isFinite(val)) {
            return memM[2] === 'in' ? inInterval(val, iv) : !inInterval(val, iv);
          }
        }
        const subStM = s.match(/^(\\?\{[^}]*\\?\}|\\emptyset|[A-Z])\s*\\(subset|subseteq|nsubseteq)\s*([A-Z])$/);
        if (subStM && sets[subStM[3]]) {
          const fB = parseExplicitFiniteSet(sets[subStM[3]]);
          if (fB) {
            const fA = subStM[1] === '\\emptyset' ? [] : (sets[subStM[1]] ? parseExplicitFiniteSet(sets[subStM[1]]) : parseExplicitFiniteSet(subStM[1]));
            if (fA) {
              const isS = fA.every((e) => fB.includes(e));
              return subStM[2] === 'nsubseteq' ? !isS : isS;
            }
          }
        }
        return null;
      };
      const hits = [];
      choices.forEach((ch, idx) => {
        const res = evalStmt(ch.content || ch.latex || ch.text || '');
        if (typeof res === 'boolean' && (wantFalse ? !res : res)) hits.push(idx);
      });
      if (hits.length > 0 && (info.multipleSelect || hits.length === 1)) {
        return info.multipleSelect
          ? makeMultiRadioPlan(hits, choices, [`Kiểm tra từng mệnh đề thuộc/tập con → chọn các mệnh đề ${wantFalse ? 'sai' : 'đúng'}.`])
          : makeRadioPlan(hits[0], choices, [`Kiểm tra mệnh đề thuộc/tập con → đáp án ${String.fromCharCode(65 + hits[0])}.`]);
      }
    }

    // Case 2c: Direct inline interval operation without named variables (e.g. "Tìm $[-2; 5] \cap (1; 8]$.")
    const inlineIvM = stem.replace(/\$/g, '').match(/([\[\(][^\]\)]+[\]\)])\s*(\\cap|\\cup|\\setminus|\\|-)\s*([\[\(][^\]\)]+[\]\)])/);
    if (inlineIvM) {
      const iv1 = parseRealInterval(inlineIvM[1]), iv2 = parseRealInterval(inlineIvM[3]);
      const op = inlineIvM[2] === '\\cap' ? 'cap' : inlineIvM[2] === '\\cup' ? 'cup' : 'diff';
      if (iv1 && iv2) {
        let resIv = null, isEmpty = false;
        if (op === 'cap') {
          const lo = Math.max(iv1.lo, iv2.lo), hi = Math.min(iv1.hi, iv2.hi);
          const loInc = iv1.lo > iv2.lo ? iv1.loInc : iv2.lo > iv1.lo ? iv2.loInc : (iv1.loInc && iv2.loInc);
          const hiInc = iv1.hi < iv2.hi ? iv1.hiInc : iv2.hi < iv1.hi ? iv2.hiInc : (iv1.hiInc && iv2.hiInc);
          if (lo > hi || (boundEq(lo, hi) && !(loInc && hiInc))) isEmpty = true;
          else resIv = { lo, hi, loInc, hiInc };
        } else if (op === 'cup') {
          const lo = Math.min(iv1.lo, iv2.lo), hi = Math.max(iv1.hi, iv2.hi);
          const loInc = iv1.lo < iv2.lo ? iv1.loInc : iv2.lo < iv1.lo ? iv2.loInc : (iv1.loInc || iv2.loInc);
          const hiInc = iv1.hi > iv2.hi ? iv1.hiInc : iv2.hi > iv1.hi ? iv2.hiInc : (iv1.hiInc || iv2.hiInc);
          resIv = { lo, hi, loInc, hiInc };
        } else {
          if (iv2.lo <= iv1.lo && iv2.hi >= iv1.hi) isEmpty = true;
          else if (iv2.lo > iv1.lo && iv2.lo <= iv1.hi && iv2.hi >= iv1.hi) resIv = { lo: iv1.lo, hi: iv2.lo, loInc: iv1.loInc, hiInc: !iv2.loInc };
          else if (iv2.hi >= iv1.lo && iv2.hi < iv1.hi && iv2.lo <= iv1.lo) resIv = { lo: iv2.hi, hi: iv1.hi, loInc: !iv2.hiInc, hiInc: iv1.hiInc };
          else resIv = iv1;
        }
        const hit = choices.findIndex((ch) => {
          const rawC = ch.content || ch.latex || ch.text || '';
          if (isEmpty && /\\emptyset|rỗng|\{\s*\}/i.test(rawC)) return true;
          const civ = parseRealInterval(rawC);
          return intervalsEqual(civ, resIv);
        });
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Tính phép toán khoảng trực tiếp → đáp án ${String.fromCharCode(65 + hit)}.`]);
      }
    }

    // Case 2d: Multi-set finite expression (e.g. "(A - B) \cup C" or "X - Y")
    const noDollarStem = stem.replace(/\$/g, '');
    const exprM = noDollarStem.match(/(?:Tìm|Tính)\s+([^.\n?*]+?(?:\\cap|\\cup|\\setminus|(?<=[A-Z)\s])(?:\\|-)(?=[A-Z(\s]))[^.\n?*]+?)(?=\*\*|\.|,|\?|$)/i);
    if (exprM && keys.length >= 2) {
      const targetExpr = exprM[1].trim();
      const finiteByVar = {};
      let allFinite = true;
      for (const k of keys) {
        const fs = parseExplicitFiniteSet(sets[k]);
        if (!fs) { allFinite = false; break; }
        finiteByVar[k] = fs;
      }
      if (allFinite) {
        const sortSet = (arr) => Array.from(new Set(arr)).sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
        const resArr = parseAndEvalSetAst(
          targetExpr,
          (v) => finiteByVar[v] || null,
          [],
          (a, b) => sortSet([...a, ...b]),
          (a, b) => sortSet(a.filter((x) => b.includes(x))),
          (a, b) => sortSet(a.filter((x) => !b.includes(x)))
        );
        if (Array.isArray(resArr)) {
          const hit = choices.findIndex((ch) => {
            const rawC = ch.content || ch.latex || ch.text || '';
            if (resArr.length === 0 && /\\emptyset|\{\s*\}|rỗng/i.test(rawC)) return true;
            const fc = parseExplicitFiniteSet(rawC);
            return fc && fc.length === resArr.length && fc.every((v, i) => v === resArr[i]);
          });
          if (hit !== -1) return makeRadioPlan(hit, choices, [`Tính ${targetExpr} = {${resArr.join(', ')}}.`]);
        }
      }
    }

    // Case 3: Binary operation (∩, ∪, \, -) — strip `$` first so `$\R$ \ $\text Q$` matches cleanly!
    const opM = noDollarStem.match(/(?:\\R|\\text\s*Q|\\mathbb\{[A-Z]\}|\b[A-Z]\b)\s*(\\cap|\\cup|\\setminus|\\|-)\s*(?:\\R|\\text\s*Q|\\mathbb\{[A-Z]\}|\b[A-Z]\b)/);
    if (opM) {
      const fullOp = opM[0];
      const op = opM[1] === '\\cap' ? 'cap' : opM[1] === '\\cup' ? 'cup' : 'diff';
      const names = Array.from(fullOp.matchAll(/(?:\\R|\\text\s*([A-Z])|\\mathbb\{([A-Z])\}|\b([A-Z])\b)/g)).map((m) =>
        m[0] === '\\R' ? 'R' : (m[1] || m[2] || m[3])
      );
      const n1 = names[0] || keys[0], n2 = names[1] || keys[1];
      const s1 = sets[n1], s2 = sets[n2];
      if (s1 !== undefined && s2 !== undefined) {
        // 3a. Finite explicit sets
        const f1 = parseExplicitFiniteSet(s1), f2 = parseExplicitFiniteSet(s2);
        if (f1 && f2) {
          let resArr = [];
          if (op === 'cap') resArr = f1.filter((x) => f2.includes(x));
          else if (op === 'cup') resArr = Array.from(new Set([...f1, ...f2])).sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
          else resArr = f1.filter((x) => !f2.includes(x));
          const hit = choices.findIndex((ch) => {
            const rawC = ch.content || ch.latex || ch.text || '';
            if (resArr.length === 0 && (/\\emptyset|\{\s*\}|rỗng/i.test(rawC))) return true;
            const fc = parseExplicitFiniteSet(rawC);
            return fc && fc.length === resArr.length && fc.every((v, i) => v === resArr[i]);
          });
          if (hit !== -1) return makeRadioPlan(hit, choices, [`Tính ${n1} ${op} ${n2} = {${resArr.join(', ')}}.`]);
        }
        // 3b. Interval sets (both discrete integer sets `{x | x là số nguyên, x < 5}` and real intervals `{x | -2 < x < 5, x là số thực}` + `\R \ A`)
        const rawIv1 = parseRealInterval(s1), rawIv2 = parseRealInterval(s2);
        const iv1 = rawIv1 || (s1 === 'số thực' && rawIv2 ? { lo: -Infinity, hi: Infinity, loInc: false, hiInc: false } : null);
        const iv2 = rawIv2 || (s2 === 'số thực' && rawIv1 ? { lo: -Infinity, hi: Infinity, loInc: false, hiInc: false } : null);
        if (iv1 && iv2) {
          const isIntDomain = /số nguyên|\\mathbb\{Z\}|\\Z\b/i.test(s1) && /số nguyên|\\mathbb\{Z\}|\\Z\b/i.test(s2);
          if (isIntDomain) {
            const toClosedZ = (iv) => {
              const lo = iv.lo === -Infinity ? -Infinity : (iv.loInc ? Math.ceil(iv.lo - 1e-9) : Math.floor(iv.lo + 1e-9) + 1);
              const hi = iv.hi === Infinity ? Infinity : (iv.hiInc ? Math.floor(iv.hi + 1e-9) : Math.ceil(iv.hi - 1e-9) - 1);
              return { lo, hi };
            };
            const z1 = toClosedZ(iv1), z2 = toClosedZ(iv2);
            let resZ = null, isEmpty = false;
            if (op === 'cap') {
              const lo = Math.max(z1.lo, z2.lo), hi = Math.min(z1.hi, z2.hi);
              if (lo > hi) isEmpty = true; else resZ = { lo, hi };
            } else if (op === 'cup') {
              if (Math.max(z1.lo, z2.lo) <= Math.min(z1.hi, z2.hi) + 1) {
                resZ = { lo: Math.min(z1.lo, z2.lo), hi: Math.max(z1.hi, z2.hi) };
              }
            } else if (op === 'diff') {
              if (z2.lo <= z1.lo && z2.hi >= z1.hi) isEmpty = true;
              else if (z2.lo > z1.lo && z2.lo <= z1.hi && z2.hi >= z1.hi) resZ = { lo: z1.lo, hi: z2.lo - 1 };
              else if (z2.hi >= z1.lo && z2.hi < z1.hi && z2.lo <= z1.lo) resZ = { lo: z2.hi + 1, hi: z1.hi };
              else if (z2.hi < z1.lo || z2.lo > z1.hi) resZ = z1;
            }
            if (isEmpty || resZ) {
              const hitZ = choices.findIndex((ch) => {
                const rawC = ch.content || ch.latex || ch.text || '';
                if (isEmpty) return /\\emptyset|rỗng|\{\s*\}/i.test(rawC);
                if (Number.isFinite(resZ.lo) && Number.isFinite(resZ.hi) && resZ.hi - resZ.lo <= 50) {
                  const fc = parseExplicitFiniteSet(rawC);
                  if (fc && fc.length === resZ.hi - resZ.lo + 1 && fc.every((v, i) => v === resZ.lo + i)) return true;
                }
                const civ = parseRealInterval(rawC);
                if (!civ) return false;
                const cz = toClosedZ(civ);
                return cz.lo === resZ.lo && cz.hi === resZ.hi;
              });
              if (hitZ !== -1) return makeRadioPlan(hitZ, choices, [`Tính phép toán tập số nguyên → đáp án ${String.fromCharCode(65 + hitZ)}.`]);
            }
          }
          // Compute exact union of 0, 1, or 2 disjoint intervals on ℝ
          let resList = [];
          if (op === 'cap') {
            const lo = Math.max(iv1.lo, iv2.lo);
            const hi = Math.min(iv1.hi, iv2.hi);
            const loInc = iv1.lo > iv2.lo ? iv1.loInc : iv2.lo > iv1.lo ? iv2.loInc : (iv1.loInc && iv2.loInc);
            const hiInc = iv1.hi < iv2.hi ? iv1.hiInc : iv2.hi < iv1.hi ? iv2.hiInc : (iv1.hiInc && iv2.hiInc);
            if (!(lo > hi || (boundEq(lo, hi) && !(loInc && hiInc)))) resList = [{ lo, hi, loInc, hiInc }];
          } else if (op === 'cup') {
            const [a, b] = iv1.lo <= iv2.lo ? [iv1, iv2] : [iv2, iv1];
            const touches = a.hi > b.lo + 1e-9 || (boundEq(a.hi, b.lo) && (a.hiInc || b.loInc));
            if (touches) {
              const hi = Math.max(a.hi, b.hi);
              const hiInc = a.hi > b.hi ? a.hiInc : b.hi > a.hi ? b.hiInc : (a.hiInc || b.hiInc);
              const loInc = boundEq(a.lo, b.lo) ? (a.loInc || b.loInc) : a.loInc;
              resList = [{ lo: a.lo, hi, loInc, hiInc }];
            } else {
              resList = [a, b];
            }
          } else if (op === 'diff') {
            const coversLo = iv2.lo < iv1.lo - 1e-9 || (boundEq(iv2.lo, iv1.lo) && (iv2.loInc || !iv1.loInc));
            const coversHi = iv2.hi > iv1.hi + 1e-9 || (boundEq(iv2.hi, iv1.hi) && (iv2.hiInc || !iv1.hiInc));
            const disjoint = iv2.hi < iv1.lo - 1e-9 || iv2.lo > iv1.hi + 1e-9 ||
              (boundEq(iv2.hi, iv1.lo) && !(iv2.hiInc && iv1.loInc)) ||
              (boundEq(iv2.lo, iv1.hi) && !(iv2.loInc && iv1.hiInc));
            if (disjoint) {
              resList = [iv1];
            } else if (coversLo && coversHi) {
              resList = [];
            } else {
              if (!coversLo) resList.push({ lo: iv1.lo, hi: iv2.lo, loInc: iv1.loInc, hiInc: !iv2.loInc });
              if (!coversHi) resList.push({ lo: iv2.hi, hi: iv1.hi, loInc: !iv2.hiInc, hiInc: iv1.hiInc });
            }
          }
          const hit = choices.findIndex((ch) => {
            const rawC = ch.content || ch.latex || ch.text || '';
            if (resList.length === 0) return /\\emptyset|rỗng|\{\s*\}/i.test(rawC);
            if (resList.length === 1) {
              if (resList[0].lo === -Infinity && resList[0].hi === Infinity && /^[\s$]*(?:\\R|\\mathbb\{R\}|R)[\s$]*$/i.test(rawC)) return true;
              const civ = parseRealInterval(rawC);
              return !/\\cup/.test(rawC) && intervalsEqual(civ, resList[0]);
            }
            if (resList.length === 2 && /\\cup/.test(rawC)) {
              const parts = rawC.split(/\\cup/).map((p) => parseRealInterval(p)).filter(Boolean);
              return parts.length === 2 &&
                ((intervalsEqual(parts[0], resList[0]) && intervalsEqual(parts[1], resList[1])) ||
                 (intervalsEqual(parts[0], resList[1]) && intervalsEqual(parts[1], resList[0])));
            }
            return false;
          });
          if (hit !== -1) return makeRadioPlan(hit, choices, [`Tính phép toán khoảng trên R → đáp án ${String.fromCharCode(65 + hit)}.`]);
        }
        // 3c. Semantic sets (R \ Q = số vô tỉ, tứ giác ∩ chữ nhật = chữ nhật, etc.)
        const sem1 = classifySemanticSet(s1), sem2 = classifySemanticSet(s2);
        if (sem1 && sem2 && !iv1 && !iv2) {
          let targetKind = null;
          let targetEmpty = false;
          if (op === 'diff' && sem1.kind === 'real' && sem2.kind === 'rational') targetKind = 'irrational';
          else if (op === 'diff' && sem1.kind === 'real' && sem2.kind === 'irrational') targetKind = 'rational';
          else if (op === 'cap') {
            if (isSemanticSubset(sem1, sem2)) targetKind = sem1.kind;
            else if (isSemanticSubset(sem2, sem1)) targetKind = sem2.kind;
            else if ((sem1.kind === 'rect' && sem2.kind === 'rhombus') || (sem1.kind === 'rhombus' && sem2.kind === 'rect')) targetKind = 'square';
            else if ((sem1.kind === 'rational' && sem2.kind === 'irrational') || (sem1.kind === 'irrational' && sem2.kind === 'rational')) targetEmpty = true;
            else if ((sem1.kind === 'odd_nat' && sem2.kind === 'even_nat') || (sem1.kind === 'even_nat' && sem2.kind === 'odd_nat')) targetEmpty = true;
          } else if (op === 'cup') {
            if (isSemanticSubset(sem1, sem2)) targetKind = sem2.kind;
            else if (isSemanticSubset(sem2, sem1)) targetKind = sem1.kind;
            else if ((sem1.kind === 'rational' && sem2.kind === 'irrational') || (sem1.kind === 'irrational' && sem2.kind === 'rational')) targetKind = 'real';
          } else if (op === 'diff') {
            if (isSemanticSubset(sem1, sem2)) targetEmpty = true;
          }
          if (targetEmpty) {
            const hit = choices.findIndex((c) => /\\emptyset|rỗng|\{\s*\}/i.test(c.content || c.latex || c.text || ''));
            if (hit !== -1) return makeRadioPlan(hit, choices, [`Hai tập hợp không có phần tử chung / kết quả là tập rỗng ∅.`]);
          } else if (targetKind) {
            const hit = choices.findIndex((c) => classifySemanticSet(c.content || c.latex || c.text || '')?.kind === targetKind);
            if (hit !== -1) return makeRadioPlan(hit, choices, [`Quan hệ tập hợp → chọn đáp án ${String.fromCharCode(65 + hit)}.`]);
          }
        }
      }
    }
    return null;
  }

  function solveInclusionExclusion(info) {
    const stem = getStemText(info).replace(/\[\[☃[^\]]*\]\]/g, '');
    const choices = info?.choices || [];
    const emitNumOrRadio = (ans, step) => {
      if (choices.length >= 2) {
        const hit = choices.findIndex((c) => Math.abs(parseMathNumber(c.content || c.latex || c.text || '') - ans) < 1e-6);
        if (hit !== -1) return makeRadioPlan(hit, choices, [step]);
      }
      return makeNumericPlan(String(ans), [step]);
    };

    // Pattern 1: explicit set sizes n(X), n(Y), n(X ∪ Y), n(X ∩ Y)
    const aM = stem.match(/(?:Tập|tập hợp)\s*\$?[A-Z]\$?\s*có\s*\$?(\d+)\$?\s*phần tử/i);
    const allSizes = Array.from(stem.matchAll(/(?:Tập(?: hợp)?\s*\$?([A-Z])\$?|\$?([A-Z])\s*(\\cup|\\cap|\\setminus|-)\s*([A-Z])\$?)\s*có\s*\$?(\d+)\$?\s*phần tử/gi));
    const sizeByName = {};
    let nA = null, nB = null, nUnion = null, nInter = null;
    for (const m of allSizes) {
      const val = parseInt(m[5], 10);
      if (m[3] === '\\cup') nUnion = val;
      else if (m[3] === '\\cap') nInter = val;
      else if (m[1]) {
        sizeByName[m[1]] = val;
        if (nA === null) nA = val;
        else nB = val;
      }
    }
    const qTail = stem.split(/Tìm|Hỏi/i).pop() || '';
    if (nA !== null && nB !== null) {
      if (/\\cap/.test(qTail) && nUnion !== null) {
        const ans = nA + nB - nUnion;
        return emitNumOrRadio(ans, `|A ∩ B| = |A| + |B| - |A ∪ B| = ${nA} + ${nB} - ${nUnion} = ${ans}`);
      }
      if (/\\cup/.test(qTail) && nInter !== null) {
        const ans = nA + nB - nInter;
        return emitNumOrRadio(ans, `|A ∪ B| = |A| + |B| - |A ∩ B| = ${nA} + ${nB} - ${nInter} = ${ans}`);
      }
      const diffQM = qTail.replace(/\$/g, '').match(/\b([A-Z])\s*(?:\\setminus|\\|-)\s*([A-Z])\b/);
      if (diffQM && sizeByName[diffQM[1]] !== undefined) {
        const interVal = nInter !== null ? nInter : (nUnion !== null ? nA + nB - nUnion : null);
        if (interVal !== null) {
          const ans = sizeByName[diffQM[1]] - interVal;
          return emitNumOrRadio(ans, `|${diffQM[1]} \\ ${diffQM[2]}| = ${sizeByName[diffQM[1]]} - ${interVal} = ${ans}`);
        }
      }
    } else if (nA !== null && nUnion !== null && nInter !== null) {
      const ans = nUnion + nInter - nA;
      if (ans >= 0) return emitNumOrRadio(ans, `|B| = |A ∪ B| + |A ∩ B| - |A| = ${nUnion} + ${nInter} - ${nA} = ${ans}`);
    }

    // Pattern 2: practical survey word problem (total / both / either / neither / only A / only one)
    const firstDoc = normalizeLatexText(stem).replace(/\blớp\s*\d+[A-Z]\d*\b/gi, 'lớp');
    const qPart = (firstDoc.split(/Hỏi|Tìm/i).pop() || '').toLowerCase();
    const bodyPart = firstDoc.slice(0, firstDoc.length - qPart.length);
    let total = null, both = null, neither = null, unionGiven = null;
    const singles = [];
    for (const seg of bodyPart.split(/[,.;]+|\s+và\s+(?=\$?\d)/i)) {
      const numM = seg.match(/\$?(\d+)\$?/);
      if (!numM) continue;
      const v = parseInt(numM[1], 10);
      const sl = seg.toLowerCase();
      if (/không\s+(?:thích|chơi|tham gia|đăng ký|biết|học|có)[^,.;]*(?:nào|cả hai)|chưa\s+[^,.;]*nào/i.test(sl)) {
        neither = v;
      } else if (/cả hai|đều\s+(?:thích|chơi|tham gia|đăng ký|biết|học)|cả\s+[^,.;]+\s+và\s+/i.test(sl)) {
        both = v;
      } else if (/ít nhất một|hoặc/i.test(sl)) {
        unionGiven = v;
      } else if (/(?:tổng cộng|có tất cả)\s+[^,.;]*\$?\d+\$?/i.test(sl) || (/(?:lớp|nhóm|trường|câu lạc bộ|khảo sát|gồm)\s+[^,.;]*\$?\d+\$?/i.test(sl) && !/thích|biết|chơi|tham gia|đăng ký|học\s+(?:tiếng|môn|võ|nhạc)|dùng|mua|ăn|uống|đọc|xem/i.test(sl)) && total === null) {
        total = v;
      } else {
        singles.push({ val: v, ctx: sl });
      }
    }
    const nums = Array.from(bodyPart.matchAll(/\b(\d+)\b/g)).map((m) => parseInt(m[1], 10));
    if (nums.length >= 3 && aM === null) {
      const a = singles[0]?.val ?? null;
      const b = singles[1]?.val ?? null;
      const effUnion = unionGiven !== null ? unionGiven : (total !== null ? total - (neither || 0) : null);
      if (/không\s+(?:thích|chơi|tham gia|đăng ký|biết|học)[^?]*nào|không.*cả hai/i.test(qPart) && total !== null && a !== null && b !== null && both !== null) {
        const ans = total - (a + b - both);
        if (ans >= 0) return emitNumOrRadio(ans, `Số không thuộc tập nào = ${total} - (${a} + ${b} - ${both}) = ${ans}`);
      }
      if (/chỉ\s+[^?]*đúng\s+(?:một|1)|chỉ\s+(?:một|1)\s+(?:môn|loại|trong)/i.test(qPart) && a !== null && b !== null) {
        const interVal = both !== null ? both : (effUnion !== null ? a + b - effUnion : null);
        if (interVal !== null) {
          const ans = (a - interVal) + (b - interVal);
          if (ans >= 0) return emitNumOrRadio(ans, `Số chỉ thuộc đúng 1 tập = (${a} - ${interVal}) + (${b} - ${interVal}) = ${ans}`);
        }
      }
      if (/chỉ\s+/i.test(qPart) && singles.length >= 2) {
        const interVal = both !== null ? both : (effUnion !== null ? a + b - effUnion : null);
        if (interVal !== null) {
          // Pick whichever single matches qPart keywords best
          const scoreCtx = (ctx) => ctx.split(/\s+/).filter((w) => w.length >= 3 && qPart.includes(w)).length;
          const pick = scoreCtx(singles[1].ctx) > scoreCtx(singles[0].ctx) ? singles[1].val : singles[0].val;
          const ans = pick - interVal;
          if (ans >= 0) return emitNumOrRadio(ans, `Chỉ thuộc 1 tập cụ thể = ${pick} - ${interVal} = ${ans}`);
        }
      }
      if (/cả hai|đều|cả\s+[^.!?\n]+\s+và/.test(qPart)) {
        if (a !== null && b !== null && effUnion !== null) {
          const ans = a + b - effUnion;
          if (ans >= 0) return emitNumOrRadio(ans, `|A ∩ B| = ${a} + ${b} - ${effUnion} = ${ans}`);
        }
        const maxN = Math.max(...nums);
        const others = nums.filter((x) => x !== maxN);
        if (others.length >= 2) {
          const ans = others[0] + others[1] - maxN;
          if (ans >= 0) return emitNumOrRadio(ans, `Số phần tử thuộc cả hai tập = ${others[0]} + ${others[1]} - ${maxN} = ${ans}`);
        }
      } else if (/ít nhất một|hoặc/.test(qPart) && nums.length >= 3) {
        const ans = (a !== null && b !== null && both !== null) ? (a + b - both) : (nums[0] + nums[1] - nums[2]);
        if (ans >= 0) return emitNumOrRadio(ans, `|A ∪ B| = ${ans}`);
      } else if (/tổng cộng|tất cả|bao nhiêu (?:học sinh|người|thành viên)/.test(qPart) && a !== null && b !== null && both !== null) {
        const ans = a + b - both + (neither || 0);
        if (ans >= 0) return emitNumOrRadio(ans, `Tổng số = ${a} + ${b} - ${both}${neither ? ` + ${neither}` : ''} = ${ans}`);
      }
    }
    return null;
  }

  // =========================================================================
  // 4. CHAPTER 2: Bất phương trình & Hệ BPT bậc nhất hai ẩn (9 exercises)
  // =========================================================================
  function parseLinearInequality(rawStr) {
    const s = normalizeLatexText(rawStr).replace(/\$/g, '').trim();
    const m = s.match(/([^<>=]+?)\s*(<=|>=|<|>)\s*([^<>=]+)/);
    if (!m) return null;
    const lhs = m[1].trim(), op = m[2], rhs = m[3].trim();
    // Discover variable names (handles `3x - 2y`, `13B + 8G`, `x + y` without requiring word boundary after digit!)
    const varNames = Array.from(new Set((lhs + ' ' + rhs).match(/(?<![a-zA-Z])[a-zA-Z](?![a-zA-Z])/g) || []));
    if (varNames.length === 0 || varNames.length > 2) return null;
    const v1 = varNames.includes('x') ? 'x' : varNames[0];
    const v2 = varNames.includes('y') ? 'y' : (varNames.find((v) => v !== v1) || 'y');
    const evalDiff = (xVal, yVal) => {
      const env = { [v1]: xVal, [v2]: yVal };
      return evalNumericExpr(lhs, env) - evalNumericExpr(rhs, env);
    };
    const f00 = evalDiff(0, 0);
    const f10 = evalDiff(1, 0);
    const f01 = evalDiff(0, 1);
    if (![f00, f10, f01].every(Number.isFinite)) return null;
    // lhs - rhs = a*v1 + b*v2 + c0 {op} 0  <=>  a*v1 + b*v2 {op} -c0
    const a = f10 - f00;
    const b = f01 - f00;
    const c = -f00;
    const isStrict = op === '<' || op === '>';
    const holds = (xVal, yVal) => {
      const d = a * xVal + b * yVal - c;
      if (op === '<') return d < -1e-9;
      if (op === '<=') return d <= 1e-9;
      if (op === '>') return d > 1e-9;
      return d >= -1e-9;
    };
    return { v1, v2, a, b, c, op, isStrict, holds, raw: m[0] };
  }

  function extractAllInequalities(stem) {
    const out = [];
    const normalized = normalizeLatexText(stem);
    // Split on \\ inside \begin{cases} or newlines or sentences
    const chunks = normalized.replace(/\\begin\{cases\}|\\end\{cases\}/g, '\n').split(/\\\\|\n|\.(?:\s|$)/);
    for (const ch of chunks) {
      if (!/[<>]/.test(ch)) continue;
      // Extract math chunk containing inequality
      const mathChunks = Array.from(ch.matchAll(/\$([^$]*[<>][^$]*)\$/g)).map((m) => m[1]);
      const cands = mathChunks.length > 0 ? mathChunks : [ch];
      for (const cand of cands) {
        const parsed = parseLinearInequality(cand);
        if (parsed && (Math.abs(parsed.a) > 1e-9 || Math.abs(parsed.b) > 1e-9)) {
          out.push(parsed);
        }
      }
    }
    return out;
  }

  function extractPointPair(stem) {
    const m = normalizeLatexText(stem).match(/\(\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*[;,]\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\)/);
    if (!m) return null;
    const x = parseMathNumber(m[1]), y = parseMathNumber(m[2]);
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
  }

  function solveCheckTwoVarInequality(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const ineqs = extractAllInequalities(stem);
    if (ineqs.length === 0 || choices.length < 2) return null;
    const pt = extractPointPair(stem);
    if (pt && choices.some((c) => /^có$/i.test((c.text || c.content || '').trim()))) {
      const ok = ineqs.every((iq) => iq.holds(pt[0], pt[1]));
      const hit = choices.findIndex((c) => (ok ? /^có$/i : /^không$/i).test((c.text || c.content || '').trim()));
      if (hit !== -1) {
        return makeRadioPlan(hit, choices, [`Thay (${pt[0]}; ${pt[1]}) vào ${ineqs.length} bất phương trình → ${ok ? 'Thỏa mãn (Có)' : 'Không thỏa mãn (Không)'}.`]);
      }
    }
    // Template B: 4 coordinate-pair choices ("Cặp số nào sau đây là nghiệm / không là nghiệm?")
    const wantNot = /không\s+(?:phải\s+)?là\s+nghiệm|không\s+thuộc/i.test(stem);
    const ptHits = [];
    let parsedCount = 0;
    choices.forEach((ch, idx) => {
      if (ch.isNoneOfTheAbove || /không có đáp án/i.test(ch.text || ch.content || '')) return;
      const cp = extractPointPair(ch.content || ch.latex || ch.text || '');
      if (!cp) return;
      parsedCount++;
      const ok = ineqs.every((iq) => iq.holds(cp[0], cp[1]));
      if (wantNot ? !ok : ok) ptHits.push(idx);
    });
    if (parsedCount >= 2) {
      if (ptHits.length === 0) {
        const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án/i.test(c.text || c.content || ''));
        if (noneIdx !== -1) ptHits.push(noneIdx);
      }
      if (ptHits.length > 0 && (info.multipleSelect || ptHits.length === 1)) {
        return info.multipleSelect
          ? makeMultiRadioPlan(ptHits, choices, [`Thay từng cặp số vào ${ineqs.length} BPT → chọn các cặp ${wantNot ? 'không thỏa mãn' : 'thỏa mãn'}.`])
          : makeRadioPlan(ptHits[0], choices, [`Thay từng cặp số vào ${ineqs.length} BPT → đáp án ${String.fromCharCode(65 + ptHits[0])}.`]);
      }
    }
    return null;
  }

  function solveGraphingInequalitiesChoice(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const ineqs = extractAllInequalities(stem);
    if (choices.length < 2) return null;
    const ge = root.KAVGraphieEngine;

    const getChoiceAlt = (ch) => {
      if (ch.imgAlt && ch.imgAlt.trim()) return ch.imgAlt.trim();
      const m = String(ch.content || ch.latex || '').match(/!\[([^\]]{10,})\]\(/);
      return m ? m[1].trim() : '';
    };

    const scoreAltClauseAgainstIneq = (clause, iq) => {
      const low = clause.toLowerCase();
      const isDashedAlt = /dashed|dotted/.test(low);
      const isSolidAlt = /solid/.test(low);
      if (iq.isStrict && isSolidAlt && !isDashedAlt) return -10;
      if (!iq.isStrict && isDashedAlt && !isSolidAlt) return -10;
      if (!isDashedAlt && !isSolidAlt) return -5;
      if (Math.abs(iq.b) > 1e-9) {
        const wantAbove = iq.b > 0 ? (iq.op === '>' || iq.op === '>=') : (iq.op === '<' || iq.op === '<=');
        const hasAbove = /\babove\b/.test(low);
        const hasBelow = /\bbelow\b/.test(low);
        if (hasAbove || hasBelow) {
          if (wantAbove && !hasAbove) return -10;
          if (!wantAbove && !hasBelow) return -10;
        }
      } else if (Math.abs(iq.a) > 1e-9) {
        const wantRight = iq.a > 0 ? (iq.op === '>' || iq.op === '>=') : (iq.op === '<' || iq.op === '<=');
        const hasRight = /\bright\b/.test(low);
        const hasLeft = /\bleft\b/.test(low);
        if (hasRight || hasLeft) {
          if (wantRight && !hasRight) return -10;
          if (!wantRight && !hasLeft) return -10;
        }
      }
      const pts = extractSpokenPointsFromAlt(clause);
      if (pts.length >= 2) {
        const norm = Math.hypot(iq.a, iq.b) || 1;
        const maxDist = Math.max(...pts.slice(0, 2).map(([x, y]) => Math.abs(iq.a * x + iq.b * y - iq.c) / norm));
        if (maxDist > 0.65) return -5;
        return 0.96 - maxDist * 0.05;
      }
      return 0.93;
    };

    const scoreVgOrAltAgainstIneqs = (vg, alt, iqList) => {
      if (vg?.shadedPolygons?.length >= iqList.length && ge?.isPointInPolygon) {
        const polys = vg.shadedPolygons;
        const [rx, ry] = vg.plotRange || [[-6, 6], [-6, 6]];
        const testPts = [];
        for (let ix = 0; ix < 6; ix++) {
          for (let iy = 0; iy < 6; iy++) {
            const tx = rx[0] + ((ix + 0.5) / 6) * (rx[1] - rx[0]);
            const ty = ry[0] + ((iy + 0.5) / 6) * (ry[1] - ry[0]);
            testPts.push([tx, ty]);
          }
        }
        const matchOne = (iq, sp) => {
          if (Boolean(sp.isDashed) !== Boolean(iq.isStrict)) return -100;
          let agree = 0, valid = 0;
          const norm = Math.hypot(iq.a, iq.b) || 1;
          for (const [tx, ty] of testPts) {
            const dist = Math.abs(iq.a * tx + iq.b * ty - iq.c) / norm;
            if (dist < 0.35) continue;
            valid++;
            if (ge.isPointInPolygon([tx, ty], sp.poly) === iq.holds(tx, ty)) agree++;
          }
          return valid > 0 ? agree / valid : 0;
        };
        if (iqList.length === 1) return matchOne(iqList[0], polys[0]);
        if (iqList.length === 2 && polys.length >= 2) {
          const s1 = matchOne(iqList[0], polys[0]) + matchOne(iqList[1], polys[1]);
          const s2 = matchOne(iqList[0], polys[1]) + matchOne(iqList[1], polys[0]);
          return Math.max(s1, s2) / 2;
        }
      }
      if (alt) {
        if (iqList.length === 1) return scoreAltClauseAgainstIneq(alt, iqList[0]);
        if (iqList.length === 2) {
          const parts = alt.split(/(?=\b(?:There is|Another)\s+(?:a |another )?(?:dashed|solid|dotted)\b)/i).filter((p) => /dashed|solid|dotted/i.test(p));
          if (parts.length >= 2) {
            const s1 = scoreAltClauseAgainstIneq(parts[0], iqList[0]) + scoreAltClauseAgainstIneq(parts[1], iqList[1]);
            const s2 = scoreAltClauseAgainstIneq(parts[0], iqList[1]) + scoreAltClauseAgainstIneq(parts[1], iqList[0]);
            return Math.max(s1, s2) / 2;
          }
        }
      }
      return -10;
    };

    // Mode A: Stem has inequality/system -> Choices are 4 graphs
    if (ineqs.length >= 1) {
      const scored = choices.map((ch, idx) => ({ idx, score: scoreVgOrAltAgainstIneqs(ch.vectorGraph, getChoiceAlt(ch), ineqs) }))
        .sort((a, b) => b.score - a.score);
      if (scored[0] && scored[0].score >= 0.88 && (!scored[1] || scored[0].score > scored[1].score + 0.05)) {
        return makeRadioPlan(scored[0].idx, choices, [
          `Đối chiếu đường bờ (${ineqs.map((q) => (q.isStrict ? 'nét đứt' : 'nét liền')).join(', ')}) và miền tô màu trên đồ thị → đáp án ${String.fromCharCode(65 + scored[0].idx)}.`
        ]);
      }
    }

    // Mode B (REVERSE): Stem has Graphie graph -> Choices are 4 algebraic inequalities or 2-inequality systems!
    const stemVg = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
    const stemAlt = getAllAlts(info).join(' ');
    if (ineqs.length === 0 && (stemVg?.shadedPolygons?.length >= 1 || /dashed|solid/i.test(stemAlt))) {
      const scoredRev = choices.map((ch, idx) => {
        const cIneqs = extractAllInequalities(ch.content || ch.latex || ch.text || '');
        if (cIneqs.length === 0) return { idx, score: -10 };
        return { idx, score: scoreVgOrAltAgainstIneqs(stemVg, stemAlt, cIneqs) };
      }).sort((a, b) => b.score - a.score);
      if (scoredRev[0] && scoredRev[0].score >= 0.88 && (!scoredRev[1] || scoredRev[0].score > scoredRev[1].score + 0.05)) {
        return makeRadioPlan(scoredRev[0].idx, choices, [
          `Đối chiếu đồ thị đề bài với từng bất phương trình/hệ đáp án → đáp án ${String.fromCharCode(65 + scoredRev[0].idx)}.`
        ]);
      }
    }
    return null;
  }

  function solveInequalityConditionOneVar(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const ineqs = extractAllInequalities(stem);
    if (ineqs.length === 0 || choices.length < 2) return null;
    const norm = normalizeLatexText(stem);
    let fixedVar = '', fixedVal = NaN;
    const eqM = norm.match(/\b([xy])\s*=\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))/);
    if (eqM) {
      fixedVar = eqM[1];
      fixedVal = parseMathNumber(eqM[2]);
    } else {
      // Also support pair notation `$(3~;y)$` or `$(x~;-7)$`!
      const pairM = norm.match(/\(\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})|x)\s*[;,]\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})|y)\s*\)/);
      if (pairM) {
        if (pairM[1] !== 'x' && pairM[2] === 'y') {
          fixedVar = 'x';
          fixedVal = parseMathNumber(pairM[1]);
        } else if (pairM[2] !== 'y' && pairM[1] === 'x') {
          fixedVar = 'y';
          fixedVal = parseMathNumber(pairM[2]);
        }
      }
    }
    if (!fixedVar || !Number.isFinite(fixedVal)) return null;
    const targetVar = fixedVar === 'x' ? 'y' : 'x';

    // Intersect 1D solution intervals from ALL inequalities in the stem (supports both single BPT and systems!)
    let lo = -Infinity, loInc = false, hi = Infinity, hiInc = false;
    let impossible = false;
    for (const iq of ineqs) {
      const coeff = targetVar === 'x' ? iq.a : iq.b;
      const rhsVal = iq.c - (fixedVar === 'x' ? iq.a : iq.b) * fixedVal;
      if (Math.abs(coeff) < 1e-9) {
        // Constant check: 0 {op} rhsVal
        const okConst = iq.op === '<' ? 0 < rhsVal - 1e-9 : iq.op === '<=' ? 0 <= rhsVal + 1e-9 : iq.op === '>' ? 0 > rhsVal + 1e-9 : 0 >= rhsVal - 1e-9;
        if (!okConst) impossible = true;
        continue;
      }
      const bound = rhsVal / coeff;
      let resOp = iq.op;
      if (coeff < 0) resOp = { '<': '>', '<=': '>=', '>': '<', '>=': '<=' }[iq.op];
      if (resOp === '>' || resOp === '>=') {
        const inc = resOp === '>=';
        if (bound > lo + 1e-9) { lo = bound; loInc = inc; }
        else if (boundEq(bound, lo)) loInc = loInc && inc;
      } else {
        const inc = resOp === '<=';
        if (bound < hi - 1e-9) { hi = bound; hiInc = inc; }
        else if (boundEq(bound, hi)) hiInc = hiInc && inc;
      }
    }
    if (lo > hi + 1e-9 || (boundEq(lo, hi) && !(loInc && hiInc))) impossible = true;

    if (impossible) {
      const noIdx = choices.findIndex((c) => /vô nghiệm|không tồn tại|không có giá trị|\\emptyset/i.test(c.content || c.latex || c.text || ''));
      if (noIdx !== -1) return makeRadioPlan(noIdx, choices, [`Thay ${fixedVar} = ${fixedVal} vào hệ BPT → vô nghiệm.`]);
      return null;
    }

    const wantIv = { lo, hi, loInc, hiInc };
    const hit = choices.findIndex((ch) => {
      const rawC = ch.content || ch.latex || ch.text || '';
      const civ = parseRealInterval(rawC);
      if (civ && intervalsEqual(civ, wantIv, 1e-4)) return true;
      if (lo === -Infinity || hi === Infinity) {
        const ciq = parseLinearInequality(rawC);
        if (!ciq) return false;
        const cc = targetVar === 'x' ? ciq.a : ciq.b;
        if (Math.abs(cc) < 1e-9) return false;
        const cBound = ciq.c / cc;
        let cOp = ciq.op;
        if (cc < 0) cOp = { '<': '>', '<=': '>=', '>': '<', '>=': '<=' }[ciq.op];
        const wantOp = hi === Infinity ? (loInc ? '>=' : '>') : (hiInc ? '<=' : '<');
        const wantBound = hi === Infinity ? lo : hi;
        return cOp === wantOp && Math.abs(cBound - wantBound) < 1e-4;
      }
      return false;
    });
    if (hit !== -1) {
      const desc = (lo !== -Infinity && hi !== Infinity)
        ? `${fmtCleanNum(lo)} ${loInc ? '≤' : '<'} ${targetVar} ${hiInc ? '≤' : '<'} ${fmtCleanNum(hi)}`
        : `${targetVar} ${hi === Infinity ? (loInc ? '>=' : '>') : (hiInc ? '<=' : '<')} ${fmtCleanNum(hi === Infinity ? lo : hi)}`;
      return makeRadioPlan(hit, choices, [`Thay ${fixedVar} = ${fixedVal} vào BPT/hệ BPT → ${desc}.`]);
    }
    return null;
  }

  function solveGraphicallyCheckInequality(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const vg = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
    const ge = root.KAVGraphieEngine;

    const ptToSegDist = (px, py, x1, y1, x2, y2) => {
      const dx = x2 - x1, dy = y2 - y1;
      const len2 = dx * dx + dy * dy;
      if (len2 < 1e-12) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };

    const pointNearLine = (pt, p1, p2, tol = 0.12) => {
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) return false;
      return Math.abs(dy * pt[0] - dx * pt[1] + p2[0] * p1[1] - p2[1] * p1[0]) / len < tol;
    };

    const pointOnPolyBorder = (pt, sp, tol = 0.1) => {
      // 1. Check exact boundary lines ONLY if they belong to this polygon `sp` (same color or collinear with an edge of `sp`)
      const poly = sp.poly || [];
      if (vg?.boundaryLines?.length) {
        const spFill = String(sp.fill || '').toLowerCase();
        for (const bl of vg.boundaryLines) {
          if (Boolean(bl.isDashed) !== Boolean(sp.isDashed)) continue;
          const blStroke = String(bl.stroke || '').toLowerCase();
          if (spFill && blStroke && spFill !== blStroke) continue;
          const sameColor = Boolean(spFill && blStroke && spFill === blStroke);
          const belongsToPoly = sameColor || (() => {
            if (!poly.length) return false;
            const qPts = [
              [bl.p1[0] * 0.75 + bl.p2[0] * 0.25, bl.p1[1] * 0.75 + bl.p2[1] * 0.25],
              [bl.p1[0] * 0.25 + bl.p2[0] * 0.75, bl.p1[1] * 0.25 + bl.p2[1] * 0.75]
            ];
            return qPts.every(([qx, qy]) => {
              for (let i = 0; i < poly.length; i++) {
                const q1 = poly[i], q2 = poly[(i + 1) % poly.length];
                if (ptToSegDist(qx, qy, q1[0], q1[1], q2[0], q2[1]) < 0.25) return true;
              }
              return false;
            });
          })();
          if (belongsToPoly && pointNearLine(pt, bl.p1, bl.p2, tol)) return true;
        }
      }
      // 2. Check polygon vertices/edges (never skip short segments on dense sampled curves!)
      const [rx, ry] = vg?.plotRange || [[-10, 10], [-10, 10]];
      for (let i = 0; i < poly.length; i++) {
        const p1 = poly[i], p2 = poly[(i + 1) % poly.length];
        // Ignore outer plot-box clipping frame edges
        const onFrameX = (Math.abs(p1[0] - rx[0]) < 0.08 && Math.abs(p2[0] - rx[0]) < 0.08) || (Math.abs(p1[0] - rx[1]) < 0.08 && Math.abs(p2[0] - rx[1]) < 0.08);
        const onFrameY = (Math.abs(p1[1] - ry[0]) < 0.08 && Math.abs(p2[1] - ry[0]) < 0.08) || (Math.abs(p1[1] - ry[1]) < 0.08 && Math.abs(p2[1] - ry[1]) < 0.08);
        if (onFrameX || onFrameY) continue;
        if (ptToSegDist(pt[0], pt[1], p1[0], p1[1], p2[0], p2[1]) < tol) return true;
      }
      return false;
    };

    // Helper: test whether point `p` satisfies the graphed inequality/system (VG first, imgAlt fallback)
    const testPointOnGraph = (p) => {
      if (vg?.shadedPolygons?.length >= 1 && ge?.isPointInPolygon) {
        return vg.shadedPolygons.every((sp) => {
          const onBorder = pointOnPolyBorder(p, sp, 0.1);
          return onBorder ? !sp.isDashed : ge.isPointInPolygon(p, sp.poly);
        });
      }
      const alt = getAllAlts(info).join(' ');
      const chunks = alt.split(/(?=(?:There\s+is|Another)\s+(?:a|another)\s+(?:solid|dashed|dotted)\s+line)/i);
      const checks = [];
      for (const sent of chunks) {
        if (!/(?:solid|dashed|dotted)\s+line/i.test(sent)) continue;
        const pts = extractSpokenPointsFromAlt(sent);
        if (pts.length >= 2) {
          const [x1, y1] = pts[0], [x2, y2] = pts[1];
          const isDashed = /dashed|dotted/i.test(sent);
          const above = /\babove\b/i.test(sent);
          const below = /\bbelow\b/i.test(sent);
          if (Math.abs(x2 - x1) > 1e-6 && (above || below)) {
            const yLine = y1 + ((y2 - y1) / (x2 - x1)) * (p[0] - x1);
            const diff = p[1] - yLine;
            checks.push(Math.abs(diff) < 1e-4 ? !isDashed : (above ? diff > 0 : diff < 0));
          } else if (Math.abs(y2 - y1) > 1e-6) {
            const diff = p[0] - x1;
            checks.push(Math.abs(diff) < 1e-4 ? !isDashed : (/\bright\b/i.test(sent) ? diff > 0 : diff < 0));
          }
        }
      }
      return checks.length > 0 ? checks.every(Boolean) : null;
    };

    // Variant A: Point check `(x0; y0)` -> Có / Không (checks ALL shaded half-planes!)
    const pt = extractPointPair(stem);
    if (pt && choices.length === 2 && choices.some((c) => /^có$/i.test((c.text || c.content || '').trim()))) {
      const inside = testPointOnGraph(pt);
      if (typeof inside === 'boolean') {
        const hit = choices.findIndex((c) => (inside ? /^có$/i : /^không$/i).test((c.text || c.content || '').trim()));
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Kiểm tra điểm (${pt[0]}; ${pt[1]}) trên miền nghiệm đồ thị → ${inside ? 'Có' : 'Không'}.`]);
      }
    }

    // Variant A2: 4 coordinate-pair choices ("Cặp số / điểm nào thuộc miền nghiệm trên đồ thị?")
    if (!pt && choices.length >= 2 && choices.filter((c) => extractPointPair(c.content || c.latex || c.text || '')).length >= 2) {
      const wantNot = /không\s+(?:phải\s+)?là\s+nghiệm|không\s+thuộc/i.test(stem);
      const hits = [];
      let anyEvaluated = false;
      choices.forEach((ch, idx) => {
        if (ch.isNoneOfTheAbove || /không có đáp án/i.test(ch.text || ch.content || '')) return;
        const cp = extractPointPair(ch.content || ch.latex || ch.text || '');
        if (!cp) return;
        const ok = testPointOnGraph(cp);
        if (typeof ok === 'boolean') {
          anyEvaluated = true;
          if (wantNot ? !ok : ok) hits.push(idx);
        }
      });
      if (anyEvaluated) {
        if (hits.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án/i.test(c.text || c.content || ''));
          if (noneIdx !== -1) hits.push(noneIdx);
        }
        if (hits.length > 0 && (info.multipleSelect || hits.length === 1)) {
          return info.multipleSelect
            ? makeMultiRadioPlan(hits, choices, [`Kiểm tra từng điểm trên miền nghiệm đồ thị → chọn các điểm ${wantNot ? 'không thuộc' : 'thuộc'}.`])
            : makeRadioPlan(hits[0], choices, [`Điểm ${wantNot ? 'không thuộc' : 'thuộc'} miền nghiệm đồ thị → đáp án ${String.fromCharCode(65 + hits[0])}.`]);
        }
      }
    }

    // Variant B: `graphing_inequalities` & `graphing_systems_of_inequalities`:
    // "Tìm điều kiện của x/y sao cho cặp số (x; -7) / (-3; y) là nghiệm của (hệ) bất phương trình..."
    const partM = normalizeLatexText(stem).match(/\(\s*([+-]?\d+(?:\.\d+)?|x)\s*[;,]\s*([+-]?\d+(?:\.\d+)?|y)\s*\)/);
    if (partM && vg?.shadedPolygons?.length >= 1 && ge?.isPointInPolygon && choices.length >= 2) {
      const fixX = partM[1] !== 'x' && partM[2] === 'y';
      const fixY = partM[2] !== 'y' && partM[1] === 'x';
      if (fixX || fixY) {
        const fixedVal = Number(fixX ? partM[1] : partM[2]);
        const targetVar = fixX ? 'y' : 'x';
        const polys = vg.shadedPolygons;
        const inSystem = (x, y) => polys.every((sp) => ge.isPointInPolygon([x, y], sp.poly));
        const isDashedAt = (bVal) => {
          if (polys.length === 1) return Boolean(polys[0].isDashed);
          const bPt = fixX ? [fixedVal, bVal] : [bVal, fixedVal];
          // Check exact boundary lines first
          if (vg?.boundaryLines?.length) {
            let bestDist = Infinity, bestDashed = false;
            for (const bl of vg.boundaryLines) {
              const dx = bl.p2[0] - bl.p1[0], dy = bl.p2[1] - bl.p1[1];
              const len = Math.hypot(dx, dy);
              if (len < 1e-6) continue;
              const d = Math.abs(dy * bPt[0] - dx * bPt[1] + bl.p2[0] * bl.p1[1] - bl.p2[1] * bl.p1[0]) / len;
              if (d < bestDist) { bestDist = d; bestDashed = Boolean(bl.isDashed); }
            }
            if (bestDist < 0.35) return bestDashed;
          }
          for (const sp of polys) {
            if (pointOnPolyBorder(bPt, sp, 0.35) && sp.isDashed) return true;
          }
          return false;
        };
        const [rx, ry] = vg.plotRange || [[-10, 10], [-10, 10]];
        const scanLo = (fixX ? ry[0] : rx[0]) + 0.1;
        const scanHi = (fixX ? ry[1] : rx[1]) - 0.1;
        const step = Math.max(0.05, (scanHi - scanLo) / 400);
        const samples = [];
        for (let t = scanLo; t <= scanHi + 1e-6; t += step) {
          if (fixX ? inSystem(fixedVal, t) : inSystem(t, fixedVal)) samples.push(t);
        }
        if (samples.length > 0) {
          const lo = samples[0], hi = samples[samples.length - 1];
          const unboundedHi = hi > scanHi - 0.4;
          const unboundedLo = lo < scanLo + 0.4;
          if (!unboundedHi && !unboundedLo) {
            const loVal = Math.round(lo * 2) / 2;
            const hiVal = Math.round(hi * 2) / 2;
            const loInc = !isDashedAt(loVal);
            const hiInc = !isDashedAt(hiVal);
            const hit = choices.findIndex((ch) => {
              const civ = parseRealInterval(ch.content || ch.latex || ch.text || '');
              return civ && Math.abs(civ.lo - loVal) < 0.35 && Math.abs(civ.hi - hiVal) < 0.35 && civ.loInc === loInc && civ.hiInc === hiInc;
            });
            if (hit !== -1) {
              return makeRadioPlan(hit, choices, [`Miền giao trên đường ${fixX ? 'x' : 'y'} = ${fixedVal} → ${loVal} ${loInc ? '≤' : '<'} ${targetVar} ${hiInc ? '≤' : '<'} ${hiVal}.`]);
            }
          } else {
            const boundVal = unboundedHi ? Math.round(lo * 2) / 2 : Math.round(hi * 2) / 2;
            const isBorderDashed = isDashedAt(boundVal);
            const wantOp = unboundedHi ? (isBorderDashed ? '>' : '>=') : (isBorderDashed ? '<' : '<=');
            const hit = choices.findIndex((ch) => {
              const ciq = parseLinearInequality(ch.content || ch.latex || ch.text || '');
              if (!ciq) return false;
              const cc = targetVar === 'x' ? ciq.a : ciq.b;
              if (Math.abs(cc) < 1e-9) return false;
              let cBound = ciq.c / cc;
              let cOp = ciq.op;
              if (cc < 0) cOp = { '<': '>', '<=': '>=', '>': '<', '>=': '<=' }[ciq.op];
              return cOp === wantOp && Math.abs(cBound - boundVal) < 0.35;
            });
            if (hit !== -1) {
              return makeRadioPlan(hit, choices, [`Miền giao trên đường ${fixX ? 'x' : 'y'} = ${fixedVal} → ${targetVar} ${wantOp} ${boundVal}.`]);
            }
          }
        }
      }
    }

    // Variant C: Feasible-region LP max/min optimization over 2+ graphed half-planes (e.g. Giang chess C & scrabble S!)
    if (choices.length >= 2 && (vg?.shadedPolygons?.length >= 2 || vg?.boundaryLines?.length >= 2) &&
        /tối đa|nhiều nhất|lớn nhất|tối thiểu|ít nhất|nhỏ nhất/i.test(stem)) {
      const boldMatches = Array.from(stem.matchAll(/\*\*([\s\S]+?)\*\*/g)).map((m) => m[1]);
      const boldQ = (boldMatches.length > 0 ? boldMatches[boldMatches.length - 1] : stem).replace(/\*/g, '').toLowerCase();
      const wantMin = /tối thiểu|ít nhất|nhỏ nhất/i.test(boldQ) && !/tối đa|nhiều nhất|lớn nhất/i.test(boldQ);
      const lines = [];
      for (const bl of vg.boundaryLines || []) {
        const [x1, y1] = bl.p1, [x2, y2] = bl.p2;
        const a = y2 - y1, b = x1 - x2, c = a * x1 + b * y1;
        if (Math.hypot(a, b) > 1e-6) lines.push({ a, b, c, isDashed: Boolean(bl.isDashed) });
      }
      const allLines = [...lines, { a: 1, b: 0, c: 0, isDashed: false }, { a: 0, b: 1, c: 0, isDashed: false }];
      const candPts = [];
      for (let i = 0; i < allLines.length; i++) {
        for (let j = i + 1; j < allLines.length; j++) {
          const det = allLines[i].a * allLines[j].b - allLines[j].a * allLines[i].b;
          if (Math.abs(det) < 1e-7) continue;
          const ix = (allLines[i].c * allLines[j].b - allLines[j].c * allLines[i].b) / det;
          const iy = (allLines[i].a * allLines[j].c - allLines[j].a * allLines[i].c) / det;
          if (ix >= -0.05 && iy >= -0.05) candPts.push([ix, iy]);
        }
      }
      let feasiblePts = candPts.filter((p) => testPointOnGraph(p) === true);
      if (feasiblePts.length === 0) {
        const [rx, ry] = vg.plotRange || [[0, 15], [0, 15]];
        const xMax = Math.min(40, Math.ceil(rx[1])), yMax = Math.min(40, Math.ceil(ry[1]));
        for (let gx = 0; gx <= xMax; gx++) {
          for (let gy = 0; gy <= yMax; gy++) {
            if (testPointOnGraph([gx, gy]) === true) feasiblePts.push([gx, gy]);
          }
        }
      }
      if (feasiblePts.length > 0) {
        const axisLbls = (vg.rawLabels || []).filter((rl) => /^[A-Z]$/.test(rl.content.replace(/\$|\\text\{|\}/g, '').trim()));
        const xAxisVar = axisLbls.find((l) => Math.abs(l.y) < 0.8 && l.x > 1)?.content.replace(/\$|\\text\{|\}/g, '').trim() || '';
        const yAxisVar = axisLbls.find((l) => Math.abs(l.x) < 0.8 && l.y > 1)?.content.replace(/\$|\\text\{|\}/g, '').trim() || '';
        const varMap = {};
        for (const m of stem.replace(/\$/g, '').matchAll(/([^.,;\n()]{3,50}?)\s+([A-Z])(?=\s+(?:và|mà|trên|của)|[.,;\n]|$)/g)) {
          const kw = m[1].replace(/^.*(?:về|biểu diễn|số lượng|số ván|số giờ|số phút|và)\s+/gi, '').toLowerCase().trim();
          if (kw.length >= 2) varMap[m[2]] = kw;
        }
        const scoreVar = (v) => {
          if (!v) return 0;
          const desc = varMap[v] || '';
          let sc = 0;
          if (new RegExp(`(?<![a-z])${v.toLowerCase()}(?![a-z])`).test(boldQ)) sc += 3;
          if (desc) {
            const toks = desc.split(/\s+/).filter((w) => w.length >= 2 && !['số', 'ván', 'của', 'và', 'là', 'hai', 'điều', 'kiện'].includes(w));
            for (const w of toks) if (boldQ.includes(w)) sc += 4;
          }
          return sc;
        };
        const useY = scoreVar(yAxisVar) >= scoreVar(xAxisVar);
        const vals = feasiblePts.map((p) => (useY ? p[1] : p[0]));
        const optVal = wantMin ? Math.min(...vals) : Math.max(...vals);
        const roundedOpt = wantMin ? Math.ceil(optVal - 1e-4) : Math.floor(optVal + 1e-4);
        const hit = choices.findIndex((ch) => {
          const cNorm = normalizeLatexText(ch.content || ch.latex || ch.text || '');
          const nums = Array.from(cNorm.matchAll(/\$?(\d+(?:\.\d+)?)\$?/g)).map((m) => Number(m[1]));
          return nums.some((n) => Math.abs(n - roundedOpt) < 1e-4 || Math.abs(n - optVal) < 0.08);
        });
        if (hit !== -1) {
          return makeRadioPlan(hit, choices, [`Miền nghiệm khả thi có cực trị trục ${useY ? (yAxisVar || 'y') : (xAxisVar || 'x')} = ${fmtCleanNum(roundedOpt)} → đáp án ${String.fromCharCode(65 + hit)}.`]);
        }
      }
    }
    return null;
  }

  function solveModelingConstraints(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const ineqs = extractAllInequalities(stem);
    const norm = normalizeLatexText(stem);

    // Helper: map variable letters (e.g. `S` -> "số sách", `G` -> "số đôi giày") from defining sentence
    const extractVarKeywordMap = (txt) => {
      const map = {};
      const clean = String(txt || '').replace(/\$/g, '');
      // Pattern 1: "Đặt/Gọi C là số giây ... chạy bộ và X là số giây ... đạp xe"
      for (const m of clean.matchAll(/(?:Đặt|Gọi|và|,)\s+([A-Z])\s+là\s+([^.\n,;]+?)(?=\s+và\s+[A-Z]\s+là|\.|,|\n|$)/gi)) {
        map[m[1]] = m[2].toLowerCase().trim();
      }
      // Pattern 2: "số câu trả lời đúng (R) và sai (W)" / "số ngày An nên tưới cây (L) và số ngày An nên rửa xe (C)"
      for (const m of clean.matchAll(/([^.,;\n()]{3,55}?)\s*\(\s*([A-Z])\s*\)/g)) {
        const kw = m[1].replace(/^(?:và|hoặc|thể hiện|biểu diễn|số lượng|số ngày|số giờ|số phút|số giây|số)\s+/gi, '').toLowerCase().trim();
        if (kw && !map[m[2]]) map[m[2]] = kw;
      }
      return map;
    };

    const keywordOverlapScore = (phrase, varDesc) => {
      if (!phrase || !varDesc) return 0;
      const stop = new Set(['là', 'số', 'của', 'mà', 'bạn', 'ấy', 'có', 'thể', 'cần', 'để', 'và', 'với', 'mỗi', 'chiếc', 'quyển', 'đôi', 'cái', 'quả', 'con', 'trong', 'theo', 'dự', 'định', 'nên', 'được', 'đồ', 'chơi', 'giây', 'phút', 'giờ', 'ngày', 'đồng', 'đô', 'la']);
      const toks = (s) => Array.from(new Set(String(s || '').toLowerCase().replace(/[^a-zà-ỹ0-9\s]/gi, ' ').split(/\s+/).filter((w) => w.length >= 2 && !stop.has(w))));
      const t1 = toks(phrase), t2 = toks(varDesc);
      let score = 0;
      for (const w of t1) if (t2.includes(w)) score += 2;
      // Bonus for matching 2-word bigrams (e.g. "chạy bộ", "đạp xe", "trực thăng", "tưới cây", "rửa xe")
      for (let i = 0; i < t1.length - 1; i++) {
        const bg = `${t1[i]} ${t1[i + 1]}`;
        if (varDesc.includes(bg)) score += 4;
      }
      return score;
    };

    // Variant 0: `expression` widget — WRITE linear inequality in 2 variables (`modeling-constraints`)
    if ((info?.widgetType === 'expression' || (choices.length === 0 && (info?.inputCount || 0) === 1)) && ineqs.length === 0) {
      // Strip parenthetical unit conversions like `($1$ gallon tương đương với khoảng $3{,}785$ l)`!
      const noConvStem = stem.replace(/\(\s*\$?1\$?\s+[^)]*(?:tương đương|bằng|khoảng)[^)]*\)/gi, ' ');
      const promptPart = (noConvStem.match(/\*\*([^*]+)\*\*/) || [noConvStem])[1] || noConvStem;
      const varMatches = Array.from(promptPart.replace(/\$/g, '').matchAll(/([^.,;\n()]{2,55}?)\s*\(\s*([A-Z])\s*\)/g));
      if (varMatches.length >= 2) {
        const v1 = varMatches[0][2], desc1 = varMatches[0][1].toLowerCase().trim();
        const v2 = varMatches[1][2], desc2 = varMatches[1][1].toLowerCase().trim();
        const story = noConvStem.replace(/\*\*[^*]+\*\*/g, ' ').replace(/\[\[☃[^\]]*\]\]/g, ' ');
        const storyNorm = normalizeLatexText(story);

        // 1. Detect inequality operator & RHS constant
        let op = null, rhs = NaN;
        const opPatterns = [
          { re: /(?:lớn hơn hoặc bằng|ít nhất|tối thiểu|không ít hơn|không dưới|từ)\s*(?:là\s*)?\$?([+-]?\d+(?:\.\d+)?)\$?/i, op: '\\ge' },
          { re: /(?:nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|tối đa|không quá|không vượt quá|không nhiều hơn|ngân sách(?: là)?|chỉ có|có sẵn|tổng cộng)\s*(?:là\s*)?\$?([+-]?\d+(?:\.\d+)?)\$?/i, op: '\\le' },
          { re: /(?:nhiều hơn|lớn hơn|trên|vượt quá)\s*(?:là\s*)?\$?([+-]?\d+(?:\.\d+)?)\$?/i, op: '>' },
          { re: /(?:ít hơn|nhỏ hơn|dưới|chưa đến|bé hơn)\s*(?:là\s*)?\$?([+-]?\d+(?:\.\d+)?)\$?/i, op: '<' }
        ];
        let rhsMatchStr = '';
        for (const p of opPatterns) {
          const m = storyNorm.match(p.re);
          if (m) {
            op = p.op;
            rhs = parseMathNumber(m[1]);
            rhsMatchStr = m[0];
            break;
          }
        }
        if (op && Number.isFinite(rhs)) {
          // 2. Find rate coefficients for v1 and v2 in the remaining clauses (excluding the RHS match!)
          const remStory = storyNorm.replace(rhsMatchStr, ' | ');
          const clauses = remStory.split(/(?:\.\s+|\s+và\s+|;\s*|\|\s*)/i).map((c) => c.trim()).filter(Boolean);
          const rateCands = [];
          for (const cl of clauses) {
            const numMs = Array.from(cl.matchAll(/\$?(\d+(?:\.\d+)?)\$?/g));
            if (numMs.length === 0) continue;
            const rawNum = parseMathNumber(numMs[0][1]);
            if (!Number.isFinite(rawNum)) continue;
            const isNeg = /(?:bị\s*trừ|trừ\s*đi|mất|giảm\s*đi)/i.test(cl) && !/(?:được\s*cộng|nhận\s*được|tăng)/i.test(cl);
            const s1 = keywordOverlapScore(cl, desc1);
            const s2 = keywordOverlapScore(cl, desc2);
            rateCands.push({ cl, val: isNeg ? -rawNum : rawNum, s1, s2 });
          }
          let a = NaN, b = NaN;
          if (rateCands.length >= 2) {
            const c0 = rateCands[0], c1 = rateCands[1];
            const directScore = c0.s1 + c1.s2;
            const swapScore = c0.s2 + c1.s1;
            if (swapScore > directScore) { a = c1.val; b = c0.val; }
            else { a = c0.val; b = c1.val; }
          } else if (rateCands.length === 0) {
            // Pure count sum like "tổng số táo (A) và cam (O) không quá 15"
            a = 1; b = 1;
          }
          if (Number.isFinite(a) && Number.isFinite(b)) {
            const fmtTerm = (coef, v, first) => {
              const absC = Math.abs(coef);
              const cStr = Math.abs(absC - 1) < 1e-9 ? '' : fmtCleanNum(absC);
              if (first) return `${coef < 0 ? '-' : ''}${cStr}${v}`;
              return `${coef < 0 ? '-' : '+'}${cStr}${v}`;
            };
            const latex = `${fmtTerm(a, v1, true)}${fmtTerm(b, v2, false)}${op}${fmtCleanNum(rhs)}`;
            return makeExprPlan(latex, [`Lập bất phương trình 2 ẩn (${v1}, ${v2}): ${latex}`]);
          }
        }
      }
    }

    // Variant 0b: `multi_widget` 2 expression inputs — WRITE 2 linear inequalities modeling a 2-resource system (e.g. spaghetti & lasagna!)
    if ((info?.inputCount || 0) >= 2 && choices.length === 0 && ineqs.length === 0 && /bất phương trình/i.test(stem)) {
      const noConvStem = stem.replace(/\(\s*\$?1\$?\s+[^)]*(?:tương đương|bằng|khoảng)[^)]*\)/gi, ' ');
      const varMap = extractVarKeywordMap(noConvStem);
      const vKeys = Object.keys(varMap);
      if (vKeys.length >= 2) {
        const [v1, v2] = [vKeys[0], vKeys[1]];
        const d1 = varMap[v1], d2 = varMap[v2];
        const story = normalizeLatexText(noConvStem.split(/\*\*Viết|\[\[☃/i)[0] || noConvStem);
        const sentences = story.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
        // Helper: extract `<num> <unit/resource phrase>` pairs inside a sentence
        const extractQuantities = (sent) => {
          const out = [];
          const clean = sent.replace(/\$/g, '');
          for (const m of clean.matchAll(/([+-]?\d+(?:\.\d+)?)\s+([^.,;\n\d]{2,36}?)(?=\s+và\s+\d|\s*[,.;]|\s*$)/gi)) {
            const val = parseMathNumber(m[1]);
            const res = m[2].trim().toLowerCase();
            if (Number.isFinite(val) && res.length >= 1) out.push({ val, res });
          }
          return out;
        };
        // Identify the 2 per-item rate sentences (matching d1 and d2) and the bound sentence(s)
        const rateSents = [];
        const boundSents = [];
        for (const s of sentences) {
          if (/^(?:gọi|đặt)\s+/i.test(s)) continue;
          const hasOpWord = /(?:nhiều hơn hoặc bằng|lớn hơn hoặc bằng|ít nhất|tối thiểu|không ít hơn|nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|tối đa|không quá|không vượt quá|nhiều hơn|lớn hơn|ít hơn|nhỏ hơn|dưới|trên|chỉ có|có sẵn|ngân sách)/i.test(s);
          const qs = extractQuantities(s);
          if (hasOpWord && qs.length >= 1) boundSents.push({ s, qs });
          else if (qs.length >= 2) rateSents.push({ s, qs });
        }
        if (rateSents.length >= 2 && boundSents.length >= 1) {
          // Pair rateSents[0..1] to v1, v2
          const r0 = rateSents[0], r1 = rateSents[1];
          const direct = keywordOverlapScore(r0.s, d1) + keywordOverlapScore(r1.s, d2);
          const swapped = keywordOverlapScore(r0.s, d2) + keywordOverlapScore(r1.s, d1);
          const [item1, item2] = swapped > direct ? [r1, r0] : [r0, r1];
          // Collect all (boundVal, op, resDesc) constraints from boundSents
          const detectOpIn = (txt) => {
            if (/lớn hơn hoặc bằng|nhiều hơn hoặc bằng|ít nhất|tối thiểu|không ít hơn|không dưới/i.test(txt)) return '\\ge';
            if (/nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|tối đa|không quá|không vượt quá|không nhiều hơn|chỉ có|có sẵn|ngân sách/i.test(txt)) return '\\le';
            if (/nhiều hơn|lớn hơn|trên|vượt quá/i.test(txt)) return '>';
            if (/ít hơn|nhỏ hơn|dưới|chưa đến|bé hơn/i.test(txt)) return '<';
            return null;
          };
          const bounds = [];
          for (const bs of boundSents) {
            const defaultOp = detectOpIn(bs.s);
            for (const q of bs.qs) {
              const localM = bs.s.match(new RegExp(`([^.,;]{0,35})\\b${fmtCleanNum(q.val).replace('.', '\\.')}\\b`));
              const op = (localM && detectOpIn(localM[1])) || defaultOp;
              if (op) bounds.push({ rhs: q.val, op, res: q.res });
            }
          }
          if (bounds.length >= 2 && item1.qs.length >= 2 && item2.qs.length >= 2) {
            const resScore = (a, b) => {
              const s = keywordOverlapScore(a, b);
              if (s > 0) return s;
              const wa = a.split(/\s+/).filter((w) => w.length >= 1);
              const wb = b.split(/\s+/).filter((w) => w.length >= 1);
              return wa.filter((w) => wb.includes(w)).length;
            };
            const fmtTerm = (coef, v, first) => {
              const absC = Math.abs(coef);
              const cStr = Math.abs(absC - 1) < 1e-9 ? '' : fmtCleanNum(absC);
              return first ? `${coef < 0 ? '-' : ''}${cStr}${v}` : `${coef < 0 ? '-' : '+'}${cStr}${v}`;
            };
            const builtIneqs = bounds.slice(0, 2).map((bd, bi) => {
              const q1 = [...item1.qs].sort((x, y) => resScore(y.res, bd.res) - resScore(x.res, bd.res))[0] || item1.qs[bi];
              const q2 = [...item2.qs].sort((x, y) => resScore(y.res, bd.res) - resScore(x.res, bd.res))[0] || item2.qs[bi];
              const latex = `${fmtTerm(q1.val, v1, true)}${fmtTerm(q2.val, v2, false)}${bd.op}${fmtCleanNum(bd.rhs)}`;
              return { latex, res: bd.res };
            });
            // Order builtIneqs to match the 2 prompt headers before [[☃ expression 1]] & [[☃ expression 2]]
            const prompts = Array.from(noConvStem.matchAll(/\*\*([^*]+)\*\*[\s\S]{0,40}\[\[☃\s*expression/gi)).map((m) => m[1].toLowerCase());
            let ordered = builtIneqs;
            if (prompts.length >= 2) {
              const dirP = resScore(prompts[0], builtIneqs[0].res) + resScore(prompts[1], builtIneqs[1].res);
              const swpP = resScore(prompts[0], builtIneqs[1].res) + resScore(prompts[1], builtIneqs[0].res);
              if (swpP > dirP) ordered = [builtIneqs[1], builtIneqs[0]];
            }
            const exprList = ordered.map((x) => x.latex);
            return {
              ok: true,
              action: 'multi_widget',
              inputs: exprList,
              expressions: exprList.map((lx) => ({ latex: lx, keystrokes: root.KAVSolver?.latexToKeystrokes?.(lx) || [] })),
              steps: [`Lập hệ 2 bất phương trình: ${exprList.join(' ; ')}`]
            };
          }
        }
      }
    }

    // Variant 4: `modeling-systems-of-linear-inequalities` choosing the right system of 2 inequalities from 4 choices!
    if (ineqs.length === 0 && choices.length >= 2 && choices.filter((c) => extractAllInequalities(c.content || c.latex || c.text || '').length >= 2).length >= 2) {
      const noConvStem = normalizeLatexText(stem.replace(/\(\s*\$?1\$?\s+[^)]*(?:tương đương|bằng|khoảng)[^)]*\)/gi, ' '));
      const varMap = extractVarKeywordMap(stem);
      const storyNums = Array.from(noConvStem.matchAll(/\$?(\d+(?:\.\d+)?)\$?/g)).map((m) => parseMathNumber(m[1])).filter(Number.isFinite);
      const sentences = noConvStem.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
      // Extract target operator cues tied to numbers in the story
      const numOpCues = [];
      for (const s of sentences) {
        for (const pat of [
          { re: /(?:lớn hơn hoặc bằng|ít nhất|tối thiểu|không ít hơn|không dưới|từ)\s*(?:là\s*)?\$?(\d+(?:\.\d+)?)\$?/gi, want: '>=' },
          { re: /(?:nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|tối đa|không quá|không vượt quá|không nhiều hơn|chỉ có|có sẵn|tổng cộng)\s*(?:là\s*)?\$?(\d+(?:\.\d+)?)\$?/gi, want: '<=' },
          { re: /(?:nhiều hơn|lớn hơn|trên|vượt quá)\s*(?:là\s*)?\$?(\d+(?:\.\d+)?)\$?/gi, want: '>' },
          { re: /(?:ít hơn|nhỏ hơn|dưới|chưa đến|bé hơn)\s*(?:là\s*)?\$?(\d+(?:\.\d+)?)\$?/gi, want: '<' }
        ]) {
          for (const m of s.matchAll(pat.re)) {
            numOpCues.push({ num: parseMathNumber(m[1]), op: pat.want, sent: s.toLowerCase() });
          }
        }
      }
      const scoredSys = choices.map((ch, idx) => {
        const cIneqs = extractAllInequalities(ch.content || ch.latex || ch.text || '');
        if (cIneqs.length < 2) return { idx, score: -100 };
        let score = 0;
        for (const iq of cIneqs) {
          // Normalize so c >= 0 (flip op if c < 0)
          const mult = iq.c < 0 ? -1 : 1;
          const a = iq.a * mult, b = iq.b * mult, c = iq.c * mult;
          const normOp = mult < 0 ? ({ '<': '>', '<=': '>=', '>': '<', '>=': '<=' }[iq.op]) : iq.op;
          // Check RHS & operator match against story cues
          const cue = numOpCues.find((q) => Math.abs(q.num - c) < 1e-4);
          if (cue) {
            score += (cue.op === normOp) ? 5 : -4;
          } else if (storyNums.some((n) => Math.abs(n - c) < 1e-4)) {
            score += 1;
          } else {
            score -= 2;
          }
          // Check coefficients match numbers in story (or implicit 1)
          for (const coef of [Math.abs(a), Math.abs(b)]) {
            if (Math.abs(coef - 1) < 1e-6 || storyNums.some((n) => Math.abs(n - coef) < 1e-4)) score += 1;
            else score -= 2;
          }
          // Check variable-coefficient pairing via keyword overlap when a != b and both != 1
          if (Math.abs(a - b) > 1e-6 && Math.abs(a) > 1e-6 && Math.abs(b) > 1e-6) {
            const d1 = varMap[iq.v1] || '', d2 = varMap[iq.v2] || '';
            const findCoefCtx = (val) => {
              const cm = noConvStem.match(new RegExp(`[^.,;\\n]{0,35}\\b${fmtCleanNum(Math.abs(val)).replace('.', '\\.')}\\b[^.,;\\n]{0,35}`));
              return cm ? cm[0].toLowerCase() : '';
            };
            const ca = findCoefCtx(a), cb = findCoefCtx(b);
            if (ca && cb && d1 && d2) {
              const direct = keywordOverlapScore(ca, d1) + keywordOverlapScore(cb, d2);
              const swapped = keywordOverlapScore(ca, d2) + keywordOverlapScore(cb, d1);
              if (direct > swapped) score += 3;
              else if (swapped > direct) score -= 3;
            }
          }
        }
        return { idx, score };
      }).sort((a, b) => b.score - a.score);
      if (scoredSys[0] && scoredSys[0].score >= 8 && (!scoredSys[1] || scoredSys[0].score > scoredSys[1].score)) {
        return makeRadioPlan(scoredSys[0].idx, choices, [`Đối chiếu hệ số và chiều bất đẳng thức của 2 ràng buộc → đáp án ${String.fromCharCode(65 + scoredSys[0].idx)}.`]);
      }
    }

    if (ineqs.length === 0) return null;

    // Variant 1: `multi_widget` (2 numeric-inputs reading a, b, or c + 1 radio Yes/No evaluating test pair!)
    if ((info?.widgetType === 'multi_widget' || (info?.inputCount >= 2 && choices.length >= 2)) && ineqs.length === 1) {
      const iq = ineqs[0];
      const varMap = extractVarKeywordMap(stem);
      const d1 = varMap[iq.v1] || '';
      const d2 = varMap[iq.v2] || '';
      const blankLines = stem.split(/\n+/).find((l) => l.includes('[[☃ numeric-input 1]]') || l.includes('[[☃ input-number 1]]')) || stem;
      const b1Ctx = (blankLines.split(/\[\[☃\s*(?:numeric-input|input-number)\s*1\]\]/)[0] || '').toLowerCase();
      const b2Ctx = ((blankLines.split(/\[\[☃\s*(?:numeric-input|input-number)\s*1\]\]/)[1] || '').split(/\[\[☃\s*(?:numeric-input|input-number)\s*2\]\]/)[0] || '').toLowerCase();
      // Identify which constant among {a, b, c} was ALREADY stated explicitly in the intro before the inequality
      const introBeforeIneq = normalizeLatexText(stem.split(iq.raw)[0] || stem.split(/\n\n/)[0] || '');
      const introNums = Array.from(introBeforeIneq.matchAll(/\$?(\d+(?:\.\d+)?)\$?/g)).map((m) => parseMathNumber(m[1]));

      const classifyBlank = (ctx) => {
        const isTotalBound = /tối thiểu|tối đa|ít nhất|nhiều nhất|tổng|mục tiêu|quãng đường|ngân sách|giá trị|chi phí|số tiền|điểm|lợi nhuận|doanh thu|khối lượng|thể tích|diện tích|giới hạn/i.test(ctx) &&
          !/mỗi|tốc độ|vận tốc|đơn giá|giá mỗi|1\s+/i.test(ctx);
        if (isTotalBound) return 'c';
        const s1 = keywordOverlapScore(ctx, d1);
        const s2 = keywordOverlapScore(ctx, d2);
        if (s1 > s2) return 'a';
        if (s2 > s1) return 'b';
        return null;
      };
      let k1 = classifyBlank(b1Ctx);
      let k2 = classifyBlank(b2Ctx);
      const valByKey = { a: Math.abs(iq.a), b: Math.abs(iq.b), c: Math.abs(iq.c) };
      // Fill any unresolved blank using whichever constants were NOT already given in intro
      const missingKeys = ['a', 'b', 'c'].filter((k) => !introNums.some((n) => Math.abs(n - valByKey[k]) < 1e-6));
      if (!k1 && k2) k1 = missingKeys.find((k) => k !== k2) || (k2 === 'c' ? 'a' : 'a');
      if (k1 && !k2) k2 = missingKeys.find((k) => k !== k1) || (k1 === 'a' ? 'b' : 'c');
      if (!k1 && !k2) {
        if (missingKeys.length >= 2) { k1 = missingKeys[0]; k2 = missingKeys[1]; }
        else { k1 = 'a'; k2 = 'b'; }
      }
      const in1 = fmtCleanNum(valByKey[k1]);
      const in2 = fmtCleanNum(valByKey[k2]);

      // Now solve the radio Yes/No question (last bold block before [[☃ radio 1]])
      const radioPart = (stem.split(/\[\[☃\s*(?:numeric-input|input-number)\s*2\]\]/).pop() || stem).replace(/\[\[☃[^\]]*\]\]/g, '');
      const rNorm = normalizeLatexText(radioPart);
      const testNumMatches = Array.from(rNorm.matchAll(/([^0-9\n,.;]{0,40})\$?([+-]?\d+(?:\.\d+)?)\$?([^0-9\n,.;]{0,40})/g))
        .map((m) => ({ val: parseMathNumber(m[2]), ctx: (m[1] + ' ' + m[3]).toLowerCase() }))
        .filter((x) => Number.isFinite(x.val));
      if (testNumMatches.length >= 2 && choices.length >= 2) {
        const t0 = testNumMatches[0], t1 = testNumMatches[1];
        const directScore = keywordOverlapScore(t0.ctx, d1) + keywordOverlapScore(t1.ctx, d2);
        const swapScore = keywordOverlapScore(t0.ctx, d2) + keywordOverlapScore(t1.ctx, d1);
        const [v1Val, v2Val] = swapScore > directScore ? [t1.val, t0.val] : [t0.val, t1.val];
        const holds = iq.holds(v1Val, v2Val);
        const radioIdx = choices.findIndex((c) => (holds ? /^có$/i : /^không$/i).test((c.text || c.content || '').trim()));
        if (radioIdx !== -1) {
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [in1, in2],
            choiceIndex: radioIdx,
            steps: [
              `Đọc hệ số từ BPT: ô 1 (${k1}) = ${in1}, ô 2 (${k2}) = ${in2}`,
              `Thay ${iq.v1}=${v1Val}, ${iq.v2}=${v2Val} vào BPT → ${holds ? 'Thỏa mãn (Có)' : 'Không thỏa mãn (Không)'}`
            ]
          };
        }
      }
    }

    if (choices.length < 2) return null;

    // Variant 2: System of 2 modeling constraints (e.g. "13B + 8G <= 220" [gỗ], "48B + 37G <= 760" [đinh], B=9, G=5)
    if (ineqs.length >= 2) {
      const varMap = extractVarKeywordMap(stem);
      const iq0 = ineqs[0];
      const d1 = varMap[iq0.v1] || '', d2 = varMap[iq0.v2] || '';
      const qPart = stem.split(/\*\*Hỏi|\*\*Bạn|Hỏi\s+/i).pop() || stem;
      const qNorm2 = normalizeLatexText(qPart);
      const qMatches = Array.from(qNorm2.matchAll(/([^0-9\n,.;]{0,30})\$?(\d+(?:\.\d+)?)\$?([^0-9\n,.;]{0,30})/g))
        .map((m) => ({ val: parseMathNumber(m[2]), ctx: (m[1] + ' ' + m[3]).toLowerCase() }))
        .filter((x) => Number.isFinite(x.val));
      if (qMatches.length >= 2) {
        const directScore = keywordOverlapScore(qMatches[0].ctx, d1) + keywordOverlapScore(qMatches[1].ctx, d2);
        const swapScore = keywordOverlapScore(qMatches[0].ctx, d2) + keywordOverlapScore(qMatches[1].ctx, d1);
        const [val1, val2] = swapScore > directScore ? [qMatches[1].val, qMatches[0].val] : [qMatches[0].val, qMatches[1].val];
        const ok1 = ineqs[0].holds(val1, val2);
        const ok2 = ineqs[1].holds(val1, val2);
        // Classify each choice: both ok / only first ok / only second ok / neither ok
        // CRITICAL: Never match substring `không` inside Vietnamese nouns like `không khí` or `không gian`!
        const hasNegPhrase = (txt) => /không\s+(?:có\s+)?(?:đủ|đáp ứng|thỏa mãn|đạt|được|thể)/i.test(txt);
        const paras = stem.split(/\n+/).map((l) => l.trim()).filter(Boolean);
        const desc1 = paras.find((l) => l.includes(ineqs[0].raw.split(/\s+/)[0]) || normalizeLatexText(l).includes(String(Math.round(Math.abs(ineqs[0].c))))) || '';
        const desc2 = paras.find((l) => l !== desc1 && (l.includes(ineqs[1].raw.split(/\s+/)[0]) || normalizeLatexText(l).includes(String(Math.round(Math.abs(ineqs[1].c)))))) || '';
        const hit = choices.findIndex((ch) => {
          const t = (ch.text || ch.content || '').toLowerCase();
          const hasNot = hasNegPhrase(t);
          const hasBut = /nhưng/.test(t);
          const hasBoth = /cả hai|cả\s+\S+.*và/.test(t);
          if (ok1 && ok2) return !hasNot && !hasBut;
          if (!ok1 && !ok2) return hasNot && !hasBut && (hasBoth || /không\s+(?:đáp ứng|đủ|có đủ).*và/.test(t));
          if (hasBut) {
            const [beforeBut, afterBut = ''] = t.split(/nhưng/);
            const beforeOk = !hasNegPhrase(beforeBut);
            const afterOk = !hasNegPhrase(afterBut);
            if (beforeOk === afterOk) return false;
            const s1Before = keywordOverlapScore(beforeBut, desc1) + keywordOverlapScore(afterBut, desc2);
            const s2Before = keywordOverlapScore(beforeBut, desc2) + keywordOverlapScore(afterBut, desc1);
            if (s1Before !== s2Before) {
              const cond1IsBefore = s1Before > s2Before;
              return cond1IsBefore ? (beforeOk === ok1 && afterOk === ok2) : (beforeOk === ok2 && afterOk === ok1);
            }
            const r1Kw = (desc1.match(/(?:tấm gỗ|gỗ|đinh|không khí|nước|năng lượng|tiền|giờ|kg|mét|người|bánh|kẹo|hộp|túi|bột|trứng|sữa|vải|sơn|xi măng)/i) || [''])[0].toLowerCase();
            if (r1Kw) {
              const r1Before = beforeBut.includes(r1Kw);
              return r1Before ? (beforeOk === ok1) : (beforeOk === ok2);
            }
            return ok1 ? beforeOk : !beforeOk;
          }
          return false;
        });
        if (hit !== -1) {
          return makeRadioPlan(hit, choices, [`Thay (${iq0.v1}=${val1}; ${iq0.v2}=${val2}): ĐK1=${ok1 ? 'Đủ' : 'Thiếu'}, ĐK2=${ok2 ? 'Đủ' : 'Thiếu'}.`]);
        }
      }
    }

    // Variant 3: Single modeling constraint (`20S + 50G >= 6000`, given G = 100 đôi giày -> find min S quyển sách)
    const iq = ineqs[0];
    const varMap = extractVarKeywordMap(stem);
    const d1 = varMap[iq.v1] || '';
    const d2 = varMap[iq.v2] || '';
    const qPart = (stem.match(/\*\*([^*]+)\*\*/) || [stem.split(/\n\n/).slice(-2).join(' ')])[1] || stem;
    const qNorm = normalizeLatexText(qPart);
    const numM = qNorm.match(/([^0-9\n]{0,30})([+-]?\d+\s+\\(?:d|t)?frac\{\d+\}\{\d+\}|[+-]?\\(?:d|t)?frac\{\d+\}\{\d+\}|[+-]?\d+(?:\.\d+)?)([^0-9\n]{0,35})/);
    if (numM) {
      const givenVal = parseMathNumber(numM[2]);
      if (Number.isFinite(givenVal)) {
        const givenCtx = (numM[1] + ' ' + numM[3]).toLowerCase();
        const scoreV1 = keywordOverlapScore(givenCtx, d1);
        const scoreV2 = keywordOverlapScore(givenCtx, d2);
        const givenIsV2 = scoreV2 > scoreV1;
        const primaryVal = givenIsV2 ? (iq.c - iq.b * givenVal) / iq.a : (iq.c - iq.a * givenVal) / iq.b;
        const altVal = givenIsV2 ? (iq.c - iq.a * givenVal) / iq.b : (iq.c - iq.b * givenVal) / iq.a;
        const isMin = /ít nhất|tối thiểu/.test(qPart.toLowerCase());
        const isMax = /nhiều nhất|tối đa/.test(qPart.toLowerCase());
        const roundTarget = (v) => (isMin ? Math.ceil(v - 1e-7) : isMax ? Math.floor(v + 1e-7) : Math.round(v));
        const orderedCands = [
          Number.isFinite(primaryVal) ? roundTarget(primaryVal) : NaN,
          primaryVal,
          Number.isFinite(altVal) ? roundTarget(altVal) : NaN,
          altVal
        ].filter((v) => Number.isFinite(v) && v >= -1e-6);
        for (const cand of orderedCands) {
          const hit = choices.findIndex((ch) => {
            const cNorm = normalizeLatexText(ch.content || ch.text || '');
            const cNums = Array.from(cNorm.matchAll(/\$?(\d+(?:\.\d+)?)\$?/g)).map((m) => parseMathNumber(m[1]));
            return cNums.some((cn) => Math.abs(cn - cand) < 1e-4);
          });
          if (hit !== -1) {
            return makeRadioPlan(hit, choices, [`Thay ${givenIsV2 ? iq.v2 : iq.v1} = ${givenVal} vào BPT → ${givenIsV2 ? iq.v1 : iq.v2} = ${fmtCleanNum(cand)}.`]);
          }
        }
      }
    }
    return null;
  }

  // =========================================================================
  // 5. CHAPTER 3: Hệ thức lượng trong tam giác (5 exercises)
  // =========================================================================
  function parseTriangleFromAltOrGraphie(info) {
    const alt = getAllAlts(info).join(' ');
    const sides = {}; // e.g. { AB: 12, BC: 16 }
    const angles = {}; // e.g. { C: 40 }
    let rightAngleVertex = '';

    const altLetters = [];
    // 1. Parse English Graphie alt
    if (alt) {
      const altTriM = alt.match(/triangle\s+([A-Z])\s*([A-Z])\s*([A-Z])/i);
      if (altTriM) altLetters.push(altTriM[1], altTriM[2], altTriM[3]);
      const raM = alt.match(/Angle\s+([A-Z])\s*([A-Z])\s*([A-Z])\s+is\s+(?:a\s+)?right\s+angle/i) ||
        alt.match(/Angle\s+([A-Z])\s+is\s+(?:a\s+)?right\s+angle/i);
      if (raM) {
        if (raM[3]) altLetters.push(raM[1], raM[2], raM[3]);
        rightAngleVertex = raM[2] || raM[1];
        angles[rightAngleVertex] = 90;
      }
      // Angles: "Angle M N O is twenty-five degrees" or "Angle C is 40 degrees" (never match across periods!)
      for (const m of alt.matchAll(/Angle\s+([A-Z])(?:\s+([A-Z])\s+([A-Z]))?\s+(?:is|measures)\s+([a-z0-9\s-]+?(?:\.\d+)?)\s+degrees?/gi)) {
        const vtx = m[2] || m[1];
        const deg = parseEnglishSpokenNumber(m[4]);
        if (Number.isFinite(deg)) angles[vtx] = deg;
      }
      // Sides: "Side M O is one point nine units" or "Side AB measures 12 units"
      for (const m of alt.matchAll(/Side\s+([A-Z])\s*([A-Z])\s+(?:is|measures)\s+([a-z0-9\s-]+?(?:\.\d+)?)(?:\s+units?|[.,]|(?:\s+and\b)|$)/gi)) {
        const key = [m[1], m[2]].sort().join('');
        const len = parseEnglishSpokenNumber(m[3]);
        if (Number.isFinite(len)) sides[key] = len;
      }
    }

    // 2. Fallback / supplement from Graphie `rawLabels` (vertices A,B,C + side midpoints + degree labels!)
    const vg = info?.vectorGraphs?.[0] || info?.graphieData;
    const vgVtxLetters = [];
    if (vg?.rawLabels?.length >= 3) {
      const vtxs = [];
      const numLbls = [];
      const angLbls = [];
      for (const rl of vg.rawLabels) {
        const c = rl.content.replace(/\$|\\text\{|\}/g, '').trim();
        if (/^[A-Z]$/.test(c)) {
          vtxs.push({ name: c, x: rl.x, y: rl.y });
        } else if (/\\circ|°|\\degree/.test(c)) {
          const deg = parseMathNumber(c);
          if (Number.isFinite(deg)) angLbls.push({ deg, x: rl.x, y: rl.y });
        } else {
          const val = parseMathNumber(c);
          if (Number.isFinite(val) && val > 0) numLbls.push({ val, x: rl.x, y: rl.y });
        }
      }
      if (vtxs.length === 3) {
        for (const v of vtxs) vgVtxLetters.push(v.name);
        if (Object.keys(sides).length < 2) {
          const pairs = [
            [vtxs[0], vtxs[1]],
            [vtxs[1], vtxs[2]],
            [vtxs[0], vtxs[2]]
          ];
          for (const nl of numLbls) {
            let bestKey = '', bestD = Infinity;
            for (const [p1, p2] of pairs) {
              const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
              const d = Math.hypot(nl.x - mx, nl.y - my);
              if (d < bestD) { bestD = d; bestKey = [p1.name, p2.name].sort().join(''); }
            }
            if (bestKey && !(bestKey in sides)) sides[bestKey] = nl.val;
          }
          for (const al of angLbls) {
            let bestV = '', bestD = Infinity;
            for (const v of vtxs) {
              const d = Math.hypot(al.x - v.x, al.y - v.y);
              if (d < bestD) { bestD = d; bestV = v.name; }
            }
            if (bestV && !(bestV in angles)) angles[bestV] = al.deg;
          }
        }
      }
    }

    // 3. Supplement from prose LaTeX in stem (e.g. "Trong \triangle ABC, biết AB = 7, AC = 9, \widehat{A} = 60^\circ")
    const stemNorm = normalizeLatexText(getStemText(info));
    for (const m of stemNorm.matchAll(/\b([A-Z])([A-Z])\s*=\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))/g)) {
      const key = [m[1], m[2]].sort().join('');
      const val = parseMathNumber(m[3]);
      if (Number.isFinite(val) && val > 0 && !(key in sides)) sides[key] = val;
    }
    for (const m of stemNorm.matchAll(/(?:\\widehat\s*\{?\s*([A-Z])\s*\}?|\\angle\s*([A-Z])|góc\s*\$?([A-Z])\$?)\s*=\s*([+-]?\d+(?:\.\d+)?)\s*(?:\^\s*\{?\s*\\circ\s*\}?|°|\\degree)?/gi)) {
      const vtx = m[1] || m[2] || m[3];
      const deg = Number(m[4]);
      if (vtx && Number.isFinite(deg) && deg > 0 && deg < 180 && !(vtx in angles)) angles[vtx] = deg;
    }
    const triNameM = stemNorm.match(/\\triangle\s*([A-Z])([A-Z])([A-Z])/);
    const triLetters = triNameM ? [triNameM[1], triNameM[2], triNameM[3]] : [];

    const vertices = Array.from(new Set([
      ...triLetters,
      ...altLetters,
      ...vgVtxLetters,
      ...Object.keys(angles),
      ...Object.keys(sides).flatMap((k) => k.split(''))
    ])).sort();
    return { vertices, sides, angles, rightAngleVertex };
  }

  function solveRelateRatiosRightTriangle(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const tri = parseTriangleFromAltOrGraphie(info);
    if (tri.vertices.length !== 3 || !tri.rightAngleVertex || choices.length < 2) return null;
    const R = tri.rightAngleVertex;
    const others = tri.vertices.filter((v) => v !== R);
    const [A, B] = others;
    const kHyp = [A, B].sort().join('');
    const sideOf = (u, v) => [u, v].sort().join('');
    const oppOf = (v) => sideOf(R, v === A ? B : A);
    const adjOf = (v) => sideOf(R, v);
    const trigSidePair = (fn, v) => {
      if (fn === 'sin') return [oppOf(v), kHyp];
      if (fn === 'cos') return [adjOf(v), kHyp];
      if (fn === 'tan') return [oppOf(v), adjOf(v)];
      if (fn === 'cot') return [adjOf(v), oppOf(v)];
      return null;
    };

    // Case 0: Cofunction proof mistake verifier (e.g. Mai proves `\cos\theta = \sin(90°-\theta)` in table!)
    const tbl = extractMarkdownTable(stem);
    if (tbl && /lỗi đầu tiên|không chính xác|sai ở|chứng minh/i.test(stem)) {
      const alt = getAllAlts(info).join(' ');
      const thM = alt.match(/Angle\s+([A-Z])\s*([A-Z])\s*([A-Z])\s+is\s+theta/i) || alt.match(/Angle\s+([A-Z])\s+is\s+theta/i);
      const thV = thM ? (thM[2] || thM[1]) : A;
      const compV = thV === A ? B : A;
      let firstWrongFn = '';
      for (const row of tbl.slice(1)) {
        const stmtCell = normalizeLatexText(row.join(' ')).replace(/\$/g, '');
        const ratioM = stmtCell.match(/\\?(sin|cos|tan)\s*\(?\s*([^)=]+?)\s*\)?\s*=\s*\\frac\{\s*([A-Z]{2})\s*\}\{\s*([A-Z]{2})\s*\}/i);
        if (ratioM) {
          const fn = ratioM[1].toLowerCase();
          const arg = ratioM[2].trim();
          const numS = ratioM[3].split('').sort().join('');
          const denS = ratioM[4].split('').sort().join('');
          const vtx = /90|-\s*\\theta/i.test(arg) ? compV : (/\\theta/i.test(arg) ? thV : (arg.match(/([A-Z])/) || [])[1]);
          const expected = vtx ? trigSidePair(fn, vtx) : null;
          if (expected && (numS !== expected[0] || denS !== expected[1])) {
            firstWrongFn = `${fn}(${arg.replace(/\s+/g, '')})`;
            const hit = choices.findIndex((ch) => {
              const nc = normalizeLatexText(ch.content || ch.latex || ch.text || '').toLowerCase();
              const hasFn = new RegExp(`\\\\?${fn}\\b`).test(nc);
              const wantsComp = /90/.test(arg);
              return /sai cạnh|tỉ số/i.test(nc) && hasFn && (wantsComp ? /90/.test(nc) : !/90/.test(nc));
            });
            if (hit !== -1) {
              return makeRadioPlan(hit, choices, [`Bước sai đầu tiên: ${firstWrongFn} phải bằng ${expected[0]}/${expected[1]}, không phải ${ratioM[3]}/${ratioM[4]} → đáp án ${String.fromCharCode(65 + hit)}.`]);
            }
            break;
          }
        }
      }
    }

    // Case 1: Symbolic right-triangle trig identity (e.g. `Biểu thức nào bằng $\tan$$R$?` -> `[A, C]`, no angle number needed!)
    const noDollarStem = normalizeLatexText(stem).replace(/\$/g, '');
    const symAskM = noDollarStem.match(/(?:bằng|biểu diễn)\s*\\?(sin|cos|tan|cot)\s*\{?\s*(?:\\widehat\s*\{?)?([A-Z])\}?\s*\}?/i);
    if (symAskM && others.includes(symAskM[2])) {
      const targetPair = trigSidePair(symAskM[1].toLowerCase(), symAskM[2]);
      const parseChoicePair = (rawC) => {
        const nc = normalizeLatexText(rawC).replace(/\$/g, '').trim();
        // 1a. Trig function of an acute angle: `\tan Q`, `\sin P`, `\cos(Q)`
        const tfM = nc.match(/^\\?(sin|cos|tan|cot)\s*\(?\s*(?:\\widehat\s*\{?)?([A-Z])\}?\s*\)?$/i);
        if (tfM && others.includes(tfM[2])) return trigSidePair(tfM[1].toLowerCase(), tfM[2]);
        // 1b. Fraction of side names OR Vietnamese `cạnh đối/kề/huyền của \widehat{Q}`
        const frM = nc.match(/\\frac\{([^{}]+)\}\{([^{}]+)\}/);
        if (frM) {
          const resolveRole = (part) => {
            const p = part.trim();
            const segM = p.match(/^\{?\s*([A-Z]{2})\s*\}?$/);
            if (segM) return segM[1].split('').sort().join('');
            const roleM = p.match(/cạnh\s+(đối|kề|huyền)(?:\s+của\s*(?:góc\s*)?(?:\\widehat\s*\{?)?([A-Z])\}?)?/i);
            if (roleM) {
              const role = roleM[1].toLowerCase();
              const v = roleM[2];
              if (role === 'huyền') return kHyp;
              if (v && others.includes(v)) return role === 'đối' ? oppOf(v) : adjOf(v);
            }
            return '';
          };
          const s1 = resolveRole(frM[1]);
          const s2 = resolveRole(frM[2]);
          if (s1 && s2) return [s1, s2];
        }
        return null;
      };
      if (targetPair) {
        const hits = [];
        choices.forEach((ch, idx) => {
          const cp = parseChoicePair(ch.content || ch.latex || ch.text || '');
          if (cp && cp[0] === targetPair[0] && cp[1] === targetPair[1]) hits.push(idx);
        });
        if (hits.length > 0) {
          return info.multipleSelect
            ? makeMultiRadioPlan(hits, choices, [`Tam giác vuông tại ${R}: ${symAskM[1]}(${symAskM[2]}) = ${targetPair[0]}/${targetPair[1]} → chọn các biểu thức tương đương.`])
            : makeRadioPlan(hits[0], choices, [`Tam giác vuông tại ${R}: ${symAskM[1]}(${symAskM[2]}) = ${targetPair[0]}/${targetPair[1]}.`]);
        }
      }
    }

    // Complete acute angles
    if (anglesHas(tri.angles, A) && !anglesHas(tri.angles, B)) tri.angles[B] = 90 - tri.angles[A];
    if (anglesHas(tri.angles, B) && !anglesHas(tri.angles, A)) tri.angles[A] = 90 - tri.angles[B];
    const degA = tri.angles[A];
    if (!Number.isFinite(degA)) return null;
    const radA = (degA * Math.PI) / 180;
    const kOppA = [R, B].sort().join('');
    const kAdjA = [R, A].sort().join('');
    // Compute all 3 side lengths (prefer Pythagorean hypot when both legs are given so rounded 1dp values stay accurate!)
    let hyp = tri.sides[kHyp], opp = tri.sides[kOppA], adj = tri.sides[kAdjA];
    if (!Number.isFinite(hyp) && Number.isFinite(opp) && Number.isFinite(adj)) {
      hyp = Math.hypot(opp, adj);
    } else if (Number.isFinite(hyp)) {
      if (!Number.isFinite(opp)) opp = hyp * Math.sin(radA);
      if (!Number.isFinite(adj)) adj = hyp * Math.cos(radA);
    } else if (Number.isFinite(opp)) {
      hyp = opp / Math.sin(radA);
      if (!Number.isFinite(adj)) adj = opp / Math.tan(radA);
    } else if (Number.isFinite(adj)) {
      hyp = adj / Math.cos(radA);
      if (!Number.isFinite(opp)) opp = adj * Math.tan(radA);
    }
    const lenMap = { [kHyp]: hyp, [kOppA]: opp, [kAdjA]: adj };
    const askM = stem.match(/(?:cạnh|độ dài(?: của)?(?: cạnh)?)\s*\$?\{?\s*([A-Z]{2})\s*\}?\$?/i);
    if (!askM) return null;
    const targetKey = askM[1].split('').sort().join('');
    const targetLen = lenMap[targetKey];
    if (!Number.isFinite(targetLen)) return null;

    const scored = [];
    choices.forEach((ch, idx) => {
      const val = evalNumericExpr(ch.content || ch.latex || ch.text || '');
      if (Number.isFinite(val)) {
        const err = Math.abs(val - targetLen);
        if (err <= Math.max(0.1, targetLen * 0.035)) scored.push({ idx, err });
      }
    });
    if (scored.length === 0) return null;
    scored.sort((a, b) => a.err - b.err);
    const hits = scored.map((s) => s.idx);
    return info.multipleSelect
      ? makeMultiRadioPlan(hits, choices, [`Tam giác vuông tại ${R}, ${askM[1]} ≈ ${roundToStr(targetLen, 2)} → chọn các biểu thức bằng ${askM[1]}.`])
      : makeRadioPlan(hits[0], choices, [`Tam giác vuông tại ${R}, ${askM[1]} ≈ ${roundToStr(targetLen, 2)} → gần nhất là ${String.fromCharCode(65 + hits[0])}.`]);
  }

  function anglesHas(obj, k) { return Number.isFinite(obj?.[k]); }

  function solveLawOfCosinesOrSines(info) {
    const stem = getStemText(info);
    const tri = parseTriangleFromAltOrGraphie(info);
    const dec = detectRoundDecimals(stem) ?? 0;

    // Also handle pure word problems where distances are in prose (3 numbers -> SSS, or 2 sides + 1 angle)
    if (tri.vertices.length === 3) {
      const [A, B, C] = tri.vertices;
      const sideOf = (v) => {
        const opp = tri.vertices.filter((x) => x !== v).sort().join('');
        return tri.sides[opp];
      };
      const a = sideOf(A), b = sideOf(B), c = sideOf(C);
      const angA = tri.angles[A], angB = tri.angles[B], angC = tri.angles[C];

      // Determine target angle or side (supports 1-letter `\widehat{C}` AND 3-letter `\widehat{ABC}`!)
      const askAngM = stem.match(/góc\s*\$?(?:\\(?:widehat|angle)\s*\{?\s*(?:[A-Z]([A-Z])[A-Z]|([A-Z]))\s*\}?|([A-Z]))\$?/i);
      const askSideM = stem.match(/(?:cạnh|độ dài(?: của)?(?: cạnh)?|đoạn thẳng)\s*\$?([A-Z]{2})\$?/i);

      // Helper to solve angle at vertex `tgt`
      const solveAngleFor = (tgt) => {
        const oppSide = sideOf(tgt);
        const others = tri.vertices.filter((v) => v !== tgt);
        const s1 = sideOf(others[0]), s2 = sideOf(others[1]);
        if (Number.isFinite(oppSide) && Number.isFinite(s1) && Number.isFinite(s2)) {
          const cosV = Math.max(-1, Math.min(1, (s1 * s1 + s2 * s2 - oppSide * oppSide) / (2 * s1 * s2)));
          const deg = (Math.acos(cosV) * 180) / Math.PI;
          return makeNumericPlan(roundToStr(deg, dec), [`Định lý côsin: cos(${tgt}) = (${s1}²+${s2}²-${oppSide}²)/(2·${s1}·${s2}) ⇒ ${tgt} ≈ ${roundToStr(deg, dec)}°`]);
        }
        for (const kv of others) {
          const kAng = tri.angles[kv];
          const kOpp = sideOf(kv);
          if (Number.isFinite(kAng) && Number.isFinite(kOpp) && Number.isFinite(oppSide)) {
            const sinT = (oppSide * Math.sin((kAng * Math.PI) / 180)) / kOpp;
            if (sinT >= -1e-6 && sinT <= 1 + 1e-6) {
              let deg = (Math.asin(Math.max(-1, Math.min(1, sinT))) * 180) / Math.PI;
              if (/góc tù|obtuse/i.test(stem)) deg = 180 - deg;
              return makeNumericPlan(roundToStr(deg, dec), [`Định lý sin: sin(${tgt}) = ${oppSide}·sin(${kAng}°)/${kOpp} ⇒ ${tgt} ≈ ${roundToStr(deg, dec)}°`]);
            }
          }
        }
        return null;
      };

      const solveSideFor = (pair, labelStr) => {
        const oppVtx = tri.vertices.find((v) => !pair.includes(v));
        const others = tri.vertices.filter((v) => v !== oppVtx);
        const s1 = sideOf(others[0]), s2 = sideOf(others[1]);
        const incAng = tri.angles[oppVtx];
        if (Number.isFinite(s1) && Number.isFinite(s2) && Number.isFinite(incAng)) {
          const len = Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - 2 * s1 * s2 * Math.cos((incAng * Math.PI) / 180)));
          return makeNumericPlan(roundToStr(len, dec), [`Định lý côsin: ${labelStr} = √(${s1}²+${s2}²-2·${s1}·${s2}·cos(${incAng}°)) ≈ ${roundToStr(len, dec)}`]);
        }
        const knownAngs = tri.vertices.filter((v) => Number.isFinite(tri.angles[v]));
        if (knownAngs.length === 2) {
          const miss = tri.vertices.find((v) => !Number.isFinite(tri.angles[v]));
          tri.angles[miss] = 180 - tri.angles[knownAngs[0]] - tri.angles[knownAngs[1]];
        }
        if (Number.isFinite(tri.angles[oppVtx])) {
          for (const kv of others) {
            const kOpp = sideOf(kv);
            if (Number.isFinite(kOpp) && Number.isFinite(tri.angles[kv])) {
              const len = (kOpp * Math.sin((tri.angles[oppVtx] * Math.PI) / 180)) / Math.sin((tri.angles[kv] * Math.PI) / 180);
              return makeNumericPlan(roundToStr(len, dec), [`Định lý sin: ${labelStr} = ${kOpp}·sin(${tri.angles[oppVtx]}°)/sin(${tri.angles[kv]}°) ≈ ${roundToStr(len, dec)}`]);
            }
          }
        }
        return null;
      };

      // 1. Find explicitly named angle
      if (askAngM) {
        const tgt = askAngM[1] || askAngM[2] || askAngM[3];
        const plan = solveAngleFor(tgt);
        if (plan) return plan;
      }

      // 2. Find explicitly named side
      if (askSideM) {
        const pair = askSideM[1].split('').sort().join('');
        const plan = solveSideFor(pair, askSideM[1]);
        if (plan) return plan;
      }

      // 2b. Word-problem graph with 2 known sides + 1 included angle -> find the 1 missing side!
      const allPairs = [
        [A, B].sort().join(''),
        [B, C].sort().join(''),
        [A, C].sort().join('')
      ];
      const missingPairs = allPairs.filter((p) => !Number.isFinite(tri.sides[p]));
      if (missingPairs.length === 1 && /khoảng cách|cách nhau|dài bao nhiêu|xa bao nhiêu|bao nhiêu (?:mét|m|km|cm|feet)/i.test(stem)) {
        const plan = solveSideFor(missingPairs[0], missingPairs[0]);
        if (plan) return plan;
      }
    }

    // 2c. Unified Graphie 3-Vertex Triangle Geometry Solver (handles ALL Law of Sines & Cosines word problems with 3 dots + `?`!)
    const vgTri = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
    if (vgTri?.closedCircles?.length === 3 && vgTri?.rawLabels?.length >= 4) {
      const verts = vgTri.closedCircles.map((c, idx) => ({ idx, x: Number(c.rawX ?? c.x), y: Number(c.rawY ?? c.y) }));
      const ptDist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
      const ptToEdgeDist = (px, py, u, v) => {
        const dx = v.x - u.x, dy = v.y - u.y;
        const l2 = dx * dx + dy * dy;
        if (l2 < 1e-12) return ptDist(px, py, u.x, u.y);
        const t = Math.max(0, Math.min(1, ((px - u.x) * dx + (py - u.y) * dy) / l2));
        return Math.hypot(px - (u.x + t * dx), py - (u.y + t * dy));
      };
      // Edge opposing vertex i is (j, k)
      const oppEdgeOf = (i) => [0, 1, 2].filter((k) => k !== i);
      const anglesByV = [NaN, NaN, NaN];
      const sidesByOppV = [NaN, NaN, NaN]; // sidesByOppV[i] = length of side opposite vertex i
      let qLabel = null;

      for (const rl of vgTri.rawLabels) {
        const raw = String(rl.content || '').trim();
        if (/\?/.test(raw)) {
          qLabel = rl;
          continue;
        }
        if (/\\circ|°|\\degree/.test(raw)) {
          const degM = raw.match(/([+-]?\d+(?:[.,]\d+)?)/);
          const deg = degM ? Number(degM[1].replace(',', '.')) : NaN;
          if (Number.isFinite(deg) && deg > 0 && deg < 180) {
            let bestV = 0, bestD = Infinity;
            for (const v of verts) {
              const d = ptDist(rl.x, rl.y, v.x, v.y);
              if (d < bestD) { bestD = d; bestV = v.idx; }
            }
            anglesByV[bestV] = deg;
          }
          continue;
        }
        // Numeric side length label (e.g. `95\,\text{m}`, `673\text{ paces}`, `50\text{ m}`, `48`)
        const cleanSide = raw.replace(/\\(?:text|mathrm|large|Large|small)\s*\{[^}]*\}/g, ' ').replace(/\\,|\\;|~|\$/g, ' ').trim();
        const numM = cleanSide.match(/^([+-]?\d+(?:[.,]\d+)?)(?:\s|$)/);
        if (numM) {
          const len = Number(numM[1].replace(',', '.'));
          if (Number.isFinite(len) && len > 0) {
            // Assign to edge whose segment + midpoint is closest
            let bestOpp = 0, bestScore = Infinity;
            for (let i = 0; i < 3; i++) {
              const [j, k] = oppEdgeOf(i);
              const mx = (verts[j].x + verts[k].x) / 2, my = (verts[j].y + verts[k].y) / 2;
              const sc = ptToEdgeDist(rl.x, rl.y, verts[j], verts[k]) * 0.7 + ptDist(rl.x, rl.y, mx, my) * 0.3;
              if (sc < bestScore) { bestScore = sc; bestOpp = i; }
            }
            sidesByOppV[bestOpp] = len;
          }
        }
      }

      if (qLabel) {
        // Fill 3rd angle if 2 angles are known
        const knownAngIdxs = [0, 1, 2].filter((i) => Number.isFinite(anglesByV[i]));
        if (knownAngIdxs.length === 2) {
          const miss = [0, 1, 2].find((i) => !Number.isFinite(anglesByV[i]));
          anglesByV[miss] = 180 - anglesByV[knownAngIdxs[0]] - anglesByV[knownAngIdxs[1]];
        }
        const askAngle = /bao nhiêu độ|số đo góc|góc đó|xoay bao nhiêu|quay bao nhiêu|\[\[\u2603[^\]]+\]\]\s*\$?(?:\\degree|\^\\circ|°)/i.test(stem);
        const askSide = !askAngle && /bao xa|khoảng cách|dài bao nhiêu|cách\s+[^?\n]*bao xa|\[\[\u2603[^\]]+\]\]\s*\$?\\text\{\s*(?:m|km|cm|ft|mi)\s*\}/i.test(stem);
        // Pick whether `?` refers to a vertex angle or an opposite-edge side
        let nearV = 0, minVD = Infinity;
        for (const v of verts) {
          const d = ptDist(qLabel.x, qLabel.y, v.x, v.y);
          if (d < minVD) { minVD = d; nearV = v.idx; }
        }
        let nearOpp = 0, minED = Infinity;
        for (let i = 0; i < 3; i++) {
          const [j, k] = oppEdgeOf(i);
          const mx = (verts[j].x + verts[k].x) / 2, my = (verts[j].y + verts[k].y) / 2;
          const sc = ptToEdgeDist(qLabel.x, qLabel.y, verts[j], verts[k]) * 0.7 + ptDist(qLabel.x, qLabel.y, mx, my) * 0.3;
          if (sc < minED) { minED = sc; nearOpp = i; }
        }
        const wantAngle = askAngle || (!askSide && minVD < minED);
        if (wantAngle) {
          const [j, k] = oppEdgeOf(nearV);
          const oppS = sidesByOppV[nearV], s1 = sidesByOppV[j], s2 = sidesByOppV[k];
          if (Number.isFinite(oppS) && Number.isFinite(s1) && Number.isFinite(s2)) {
            const cosV = Math.max(-1, Math.min(1, (s1 * s1 + s2 * s2 - oppS * oppS) / (2 * s1 * s2)));
            const deg = (Math.acos(cosV) * 180) / Math.PI;
            return makeNumericPlan(roundToStr(deg, dec), [`Định lý côsin từ hình tam giác (SSS: ${s1}, ${s2}, đối ${oppS}) ⇒ góc ≈ ${roundToStr(deg, dec)}°`]);
          }
          for (const kv of [j, k]) {
            if (Number.isFinite(anglesByV[kv]) && Number.isFinite(sidesByOppV[kv]) && Number.isFinite(oppS)) {
              const sinT = (oppS * Math.sin((anglesByV[kv] * Math.PI) / 180)) / sidesByOppV[kv];
              if (sinT >= -1e-6 && sinT <= 1 + 1e-6) {
                let deg = (Math.asin(Math.max(-1, Math.min(1, sinT))) * 180) / Math.PI;
                if (/góc tù|obtuse/i.test(stem)) deg = 180 - deg;
                return makeNumericPlan(roundToStr(deg, dec), [`Định lý sin từ hình tam giác: sin(?) = ${oppS}·sin(${anglesByV[kv]}°)/${sidesByOppV[kv]} ⇒ góc ≈ ${roundToStr(deg, dec)}°`]);
              }
            }
          }
        } else {
          const [j, k] = oppEdgeOf(nearOpp);
          const s1 = sidesByOppV[j], s2 = sidesByOppV[k], incAng = anglesByV[nearOpp];
          if (Number.isFinite(s1) && Number.isFinite(s2) && Number.isFinite(incAng)) {
            const len = Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - 2 * s1 * s2 * Math.cos((incAng * Math.PI) / 180)));
            return makeNumericPlan(roundToStr(len, dec), [`Định lý côsin từ hình tam giác (SAS) ⇒ cạnh ≈ ${roundToStr(len, dec)}`]);
          }
          if (Number.isFinite(incAng)) {
            for (const kv of [j, k]) {
              if (Number.isFinite(sidesByOppV[kv]) && Number.isFinite(anglesByV[kv])) {
                const len = (sidesByOppV[kv] * Math.sin((incAng * Math.PI) / 180)) / Math.sin((anglesByV[kv] * Math.PI) / 180);
                return makeNumericPlan(roundToStr(len, dec), [`Định lý sin từ hình tam giác: ${sidesByOppV[kv]}·sin(${incAng}°)/sin(${anglesByV[kv]}°) ≈ ${roundToStr(len, dec)}`]);
              }
            }
          }
        }
      }
    }

    // 3. Pure prose word problem fallback (SSS -> angle; SAS -> opposite side)
    const normStem = normalizeLatexText(stem);
    const degMatches = Array.from(normStem.matchAll(/\$?(\d+(?:\.\d+)?)\$?\s*(?:\^\s*\{?\s*\\circ\s*\}?|°|\\degree|độ)/gi))
      .map((m) => Number(m[1]))
      .filter((v) => Number.isFinite(v) && v > 0 && v < 180);
    const nonDegNums = Array.from(normStem.replace(/\$?\d+(?:\.\d+)?\$?\s*(?:\^\s*\{?\s*\\circ\s*\}?|°|\\degree|độ)/gi, ' ').matchAll(/\$(\d+(?:\.\d+)?)\$/g))
      .map((m) => Number(m[1]))
      .filter((v) => Number.isFinite(v) && v > 0);
    if (nonDegNums.length === 3 && /bao nhiêu độ|góc/i.test(stem)) {
      const [s1, s2, sep] = nonDegNums;
      if (s1 + s2 > sep && s1 + sep > s2 && s2 + sep > s1) {
        const cosV = Math.max(-1, Math.min(1, (s1 * s1 + s2 * s2 - sep * sep) / (2 * s1 * s2)));
        const deg = (Math.acos(cosV) * 180) / Math.PI;
        return makeNumericPlan(roundToStr(deg, dec), [`Định lý côsin (SSS: ${s1}, ${s2}, đối diện ${sep}) → góc ≈ ${roundToStr(deg, dec)}°`]);
      }
    }
    if (nonDegNums.length === 2 && degMatches.length === 1 && /khoảng cách|cách nhau|dài|xa/i.test(stem)) {
      const [s1, s2] = nonDegNums;
      const ang = degMatches[0];
      const len = Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - 2 * s1 * s2 * Math.cos((ang * Math.PI) / 180)));
      return makeNumericPlan(roundToStr(len, dec), [`Định lý côsin (SAS: ${s1}, ${s2}, góc ${ang}°) → cạnh đối ≈ ${roundToStr(len, dec)}`]);
    }
    return null;
  }

  function solveHeronArea(info) {
    const stem = getStemText(info);
    // Strip only the trailing `có dạng p\sqrt{K}` suffix — NEVER split on leading "Tính diện tích..."!
    const beforeForm = stem.replace(/sẽ\s*có\s*dạng[\s\S]*$/i, '').replace(/có\s*dạng[\s\S]*$/i, '');
    const mathWrapped = Array.from(normalizeLatexText(beforeForm).matchAll(/\$\s*(\d+(?:\.\d+)?)\s*\$/g))
      .map((m) => Number(m[1]))
      .filter((v) => Number.isFinite(v) && v > 0);
    const sides = mathWrapped.length >= 3
      ? mathWrapped
      : Array.from(normalizeLatexText(beforeForm).matchAll(/\$?(\d+(?:\.\d+)?)\$?(?=\s*(?:cm|m|dm|mm|km|đơn vị|,|và|\s))/gi))
          .map((m) => Number(m[1]))
          .filter((v) => Number.isFinite(v) && v > 0);
    if (sides.length < 3) return null;
    const [a, b, c] = sides.slice(0, 3);
    const s = (a + b + c) / 2;
    const areaSq = s * (s - a) * (s - b) * (s - c);
    if (areaSq <= 0) return null;
    const area = Math.sqrt(areaSq);
    // Check if question asks for `p` in `p\sqrt{K}`
    const radM = stem.match(/[a-zA-Z]\s*\\sqrt\{(\d+)\}/);
    if (radM) {
      const K = Number(radM[1]);
      const pVal = Math.sqrt(areaSq / K);
      const ans = fmtCleanNum(pVal);
      return makeNumericPlan(ans, [`Heron: s = ${s}, S = √(${areaSq}) = ${ans}√${K} ⇒ p = ${ans}`]);
    }
    if (info?.choices?.length >= 2) {
      const hit = info.choices.findIndex((ch) => Math.abs(evalNumericExpr(ch.content || ch.latex || ch.text || '') - area) < 0.05);
      if (hit !== -1) return makeRadioPlan(hit, info.choices, [`Heron: S = √(${areaSq}) ≈ ${roundToStr(area, 2)} → đáp án ${String.fromCharCode(65 + hit)}.`]);
    }
    if (info?.widgetType === 'expression' && Math.abs(areaSq - Math.round(areaSq)) < 1e-6) {
      const sr = simplifySqrt(Math.round(areaSq));
      return makeExprPlan(sr.latex, [`Heron: s = ${s}, S = √${Math.round(areaSq)} = ${sr.latex}`]);
    }
    const dec = detectRoundDecimals(stem);
    const ans = dec !== null ? roundToStr(area, dec) : fmtCleanNum(area);
    return makeNumericPlan(ans, [`Công thức Heron: s = ${s}, S = √(${s}(${s}-${a})(${s}-${b})(${s}-${c})) = ${ans}`]);
  }

  // =========================================================================
  // 6. CHAPTER 4: Vectơ (11 exercises)
  // =========================================================================
  function extractNamedVectors(stem) {
    const out = {};
    const norm = normalizeLatexText(stem);
    for (const m of norm.matchAll(/\\(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z]+)\s*\}?\s*&?\s*=\s*(?:\(|\\langle)\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*[;,]\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*(?:\)|\\rangle)/g)) {
      const x = parseMathNumber(m[2]), y = parseMathNumber(m[3]);
      if (Number.isFinite(x) && Number.isFinite(y)) out[m[1]] = [x, y];
    }
    return out;
  }

  function extractArrowLetter(label) {
    const s = normalizeLatexText(String(label || '').replace(/[\u20D0-\u20FF]/g, ''));
    const m = s.match(/(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?/) || s.match(/([a-zA-Z])\s*\}*\$*$/);
    return m ? m[1] : '';
  }

  function solveEquivalentVectors(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const vg = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
    if (!vg?.vectorArrows?.length || choices.length < 2) return null;
    const low = stem.toLowerCase();
    const normLow = normalizeLatexText(stem).toLowerCase();
    const findChoiceForLetter = (ltr) => choices.findIndex((c) => {
      const nc = normalizeLatexText(c.content || c.latex || c.text || '');
      return new RegExp(`\\\\vec\\s*\\{?\\s*${ltr}\\s*\\}?|(?<![a-zA-Z])${ltr}(?![a-zA-Z])`).test(nc);
    });

    // Template A: Compass direction matching (BOTH angled `lệch θ° về bên trái/phải của hướng H` AND cardinal directions!)
    const cardinalDeg = (dir) => {
      if (/đông bắc|northeast/.test(dir)) return 45;
      if (/tây bắc|northwest/.test(dir)) return 135;
      if (/tây nam|southwest/.test(dir)) return 225;
      if (/đông nam|southeast/.test(dir)) return 315;
      if (/đông|\beast\b/.test(dir)) return 0;
      if (/bắc|\bnorth\b/.test(dir)) return 90;
      if (/tây|\bwest\b/.test(dir)) return 180;
      if (/nam|\bsouth\b/.test(dir)) return 270;
      return null;
    };
    let targetDeg = null;
    const offsetM = normLow.match(/(?:lệch|xoay|quay)\s*\$?(\d+(?:\.\d+)?)\s*(?:\\degree|\^\s*\{?\\circ\}?|°|độ)?\$?\s*(?:về\s*)?(?:bên\s*)?(trái|phải)\s*(?:của|so với)?\s*(?:hướng|phía)\s*(đông bắc|tây bắc|tây nam|đông nam|đông|tây|nam|bắc)/i);
    if (offsetM) {
      const theta = Number(offsetM[1]);
      const baseD = cardinalDeg(offsetM[3]);
      if (Number.isFinite(theta) && baseD !== null) {
        // Facing base direction on standard compass (E=0, N=90, W=180, S=270): left = +theta (CCW), right = -theta (CW)!
        targetDeg = (baseD + (/trái/i.test(offsetM[2]) ? theta : -theta) + 720) % 360;
      }
    }
    if (targetDeg === null) {
      const towardM = normLow.match(/\$?(\d+(?:\.\d+)?)\s*(?:\\degree|\^\s*\{?\\circ\}?|°|độ)\$?\s*(?:về\s*)?(?:phía|hướng)\s*(đông|tây|nam|bắc)\s*(?:của|so với)\s*(?:hướng|phía)\s*(đông|tây|nam|bắc)/i);
      if (towardM) {
        const theta = Number(towardM[1]);
        const towardD = cardinalDeg(towardM[2]);
        const baseD = cardinalDeg(towardM[3]);
        if (Number.isFinite(theta) && towardD !== null && baseD !== null) {
          const diff = ((towardD - baseD + 540) % 360) - 180;
          targetDeg = (baseD + Math.sign(diff || 1) * theta + 720) % 360;
        }
      }
    }
    if (targetDeg === null) {
      if (/đông bắc|northeast/.test(low)) targetDeg = 45;
      else if (/tây bắc|northwest/.test(low)) targetDeg = 135;
      else if (/tây nam|southwest/.test(low)) targetDeg = 225;
      else if (/đông nam|southeast/.test(low)) targetDeg = 315;
      else if (/hướng đông|phía đông|\beast\b/.test(low)) targetDeg = 0;
      else if (/hướng bắc|phía bắc|\bnorth\b/.test(low)) targetDeg = 90;
      else if (/hướng tây|phía tây|\bwest\b/.test(low)) targetDeg = 180;
      else if (/hướng nam|phía nam|\bsouth\b/.test(low)) targetDeg = 270;
    }

    if (targetDeg !== null) {
      const hits = [];
      for (const arr of vg.vectorArrows) {
        const diff = Math.min(Math.abs(arr.angleDeg - targetDeg), 360 - Math.abs(arr.angleDeg - targetDeg));
        if (diff <= 12) {
          const ltr = extractArrowLetter(arr.label);
          if (ltr) {
            const ci = findChoiceForLetter(ltr);
            if (ci !== -1 && !hits.includes(ci)) hits.push(ci);
          }
        }
      }
      if (hits.length > 0) {
        return info.multipleSelect
          ? makeMultiRadioPlan(hits, choices, [`Hướng ${targetDeg}° khớp các vectơ có góc chỉ hướng tương ứng trên hình.`])
          : makeRadioPlan(hits[0], choices, [`Hướng ${targetDeg}° khớp vectơ ở đáp án ${String.fromCharCode(65 + hits[0])}.`]);
      }
    }

    // Template B: Compare arrows against a named reference vector `\vec u` (`bằng nhau`, `cùng hướng`, `ngược hướng`, `đối nhau`, `cùng độ dài`, `cùng phương`)
    const refM = normalizeLatexText(stem).match(/(?:bằng|tương đương|cùng hướng|ngược hướng|đối|cùng phương|cùng độ dài)[^?\n]{0,25}\\(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?/i) ||
      normalizeLatexText(stem).match(/\\(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?/);
    if (refM) {
      const refName = refM[1];
      const refArr = vg.vectorArrows.find((a) => extractArrowLetter(a.label) === refName);
      if (refArr) {
        const wantEqual = /bằng(?:\s+vectơ|\s+nhau)|tương đương/i.test(low) && !/độ dài/i.test(low);
        const wantSameDir = /cùng hướng/i.test(low);
        const wantOppDir = /ngược hướng/i.test(low);
        const wantOppVec = /vectơ đối|đối nhau|đối của/i.test(low);
        const wantParallel = /cùng phương/i.test(low);
        const wantSameLen = /cùng độ dài|bằng độ dài|độ dài bằng/i.test(low);
        const hits = [];
        for (const arr of vg.vectorArrows) {
          const ltr = extractArrowLetter(arr.label);
          if (!ltr || ltr === refName) continue;
          const ci = findChoiceForLetter(ltr);
          if (ci === -1) continue;
          const angDiff = Math.min(Math.abs(arr.angleDeg - refArr.angleDeg), 360 - Math.abs(arr.angleDeg - refArr.angleDeg));
          const sameLen = Math.abs(arr.len - refArr.len) < Math.max(0.35, refArr.len * 0.08);
          let ok = false;
          if (wantOppVec) ok = Math.hypot(arr.dx + refArr.dx, arr.dy + refArr.dy) < 0.4;
          else if (wantSameDir) ok = angDiff <= 12;
          else if (wantOppDir) ok = Math.abs(angDiff - 180) <= 12;
          else if (wantParallel) ok = angDiff <= 12 || Math.abs(angDiff - 180) <= 12;
          else if (wantSameLen) ok = sameLen;
          else if (wantEqual) ok = Math.hypot(arr.dx - refArr.dx, arr.dy - refArr.dy) < 0.4;
          if (ok && !hits.includes(ci)) hits.push(ci);
        }
        if (hits.length > 0) {
          return info.multipleSelect
            ? makeMultiRadioPlan(hits, choices, [`So sánh với vectơ ${refName} trên hình vẽ → chọn các đáp án khớp.`])
            : makeRadioPlan(hits[0], choices, [`So sánh với vectơ ${refName} trên hình vẽ → đáp án ${String.fromCharCode(65 + hits[0])}.`]);
        }
      }
    }
    return null;
  }

  function solveVectorAdditionGraphical(info) {
    const stem = getStemText(info);
    const choices = info?.choices || [];
    const vg = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
    if (choices.length < 2) return null;

    // Type C: Tip-to-tail (quy tắc ba điểm / tam giác) vs Tail-to-tail (hình bình hành) among choice SVGs (`ka-content-images` / Graphie)
    if (choices.every((c) => c.vectorGraph?.vectorArrows?.length >= 2) &&
        /quy tắc ba điểm|quy tắc tam giác|hình bình hành|bước đầu tiên/i.test(stem)) {
      const wantParallelogram = /hình bình hành/i.test(stem) && !/quy tắc ba điểm|quy tắc tam giác/i.test(stem);
      const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      let bestIdx = -1, bestScore = Infinity;
      choices.forEach((ch, idx) => {
        const arr = ch.vectorGraph.vectorArrows;
        const [v0, v1] = [arr[0], arr[1]];
        const tt = dist(v0.tail, v1.tail);
        const hh = dist(v0.head, v1.head);
        const h0t1 = dist(v0.head, v1.tail);
        const h1t0 = dist(v1.head, v0.tail);
        const htMin = Math.min(h0t1, h1t0);
        if (wantParallelogram) {
          if (tt < 0.7 && htMin > 1.0 && tt < bestScore) { bestScore = tt; bestIdx = idx; }
        } else {
          if (htMin < 0.9 && tt > 1.0 && hh > 1.0 && htMin < bestScore) { bestScore = htMin; bestIdx = idx; }
        }
      });
      if (bestIdx !== -1) {
        return makeRadioPlan(bestIdx, choices, [`Kiểm tra vị trí đầu-đuôi các vectơ (${wantParallelogram ? 'chung gốc' : 'nối tiếp đầu-đuôi'}) → đáp án ${String.fromCharCode(65 + bestIdx)}.`]);
      }
    }

    if (!vg?.vectorArrows?.length) return null;

    // Type A: 3 arrows a, b, c in one diagram -> find identity `v1 + v2 = v3` or `v1 - v2 = v3`
    if (vg.vectorArrows.length >= 3 && choices.some((c) => /[+\-]/.test(c.content || c.latex || ''))) {
      const byName = {};
      for (const a of vg.vectorArrows) {
        const nm = (a.label.match(/(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?/) || a.label.match(/([a-zA-Z])\}*\s*$/) || [])[1];
        if (nm) byName[nm] = a;
      }
      const hit = choices.findIndex((ch) => {
        const m = (ch.content || ch.latex || '').match(/(?:vec|overrightarrow)\s*\{?\s*([a-z])\s*\}?\s*([+\-])\s*\\?(?:vec|overrightarrow)\s*\{?\s*([a-z])\s*\}?\s*=\s*\\?(?:vec|overrightarrow)\s*\{?\s*([a-z])\s*\}?/i);
        if (!m) return false;
        const v1 = byName[m[1]], op = m[2], v2 = byName[m[3]], v3 = byName[m[4]];
        if (!v1 || !v2 || !v3) return false;
        const rx = op === '-' ? (v1.dx - v2.dx) : (v1.dx + v2.dx);
        const ry = op === '-' ? (v1.dy - v2.dy) : (v1.dy + v2.dy);
        return Math.hypot(rx - v3.dx, ry - v3.dy) < 0.6;
      });
      if (hit !== -1) return makeRadioPlan(hit, choices, [`Kiểm tra quy tắc 3 điểm từ tọa độ mũi tên trên hình → đáp án ${String.fromCharCode(65 + hit)}.`]);
    }

    // Type B: stem has 2+ arrows (a, b[, c...]), choices are Graphie SVG images showing resultant linear combination (e.g. a+b, a-b, a+b+c!)
    if (vg.vectorArrows.length >= 2 && choices.some((c) => c.vectorGraph?.vectorArrows?.length)) {
      const byName = {};
      for (const a of vg.vectorArrows) {
        const nm = extractArrowLetter(a.label);
        if (nm) byName[nm] = a;
      }
      const normStem = normalizeLatexText(stem);
      const comboM = normStem.match(/([+-]?\s*(?:\d+\s*)?\\(?:vec|overrightarrow)\s*\{?\s*[a-zA-Z]\s*\}?(?:\s*[+-]\s*(?:\d+\s*)?\\(?:vec|overrightarrow)\s*\{?\s*[a-zA-Z]\s*\}?)+)/);
      let tx = 0, ty = 0, parsedCombo = false;
      if (comboM) {
        const terms = Array.from(comboM[1].matchAll(/([+-])?\s*(\d+)?\s*\\(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?/g));
        if (terms.length >= 2 && terms.every((t) => Boolean(byName[t[3]]))) {
          for (const t of terms) {
            const sign = t[1] === '-' ? -1 : 1;
            const coef = t[2] ? Number(t[2]) : 1;
            const arr = byName[t[3]];
            tx += sign * coef * arr.dx;
            ty += sign * coef * arr.dy;
          }
          parsedCombo = true;
        }
      }
      if (!parsedCombo) {
        const a0 = vg.vectorArrows[0], a1 = vg.vectorArrows[1];
        const isSub = /-|hiệu/.test(stem);
        tx = isSub ? a0.dx - a1.dx : a0.dx + a1.dx;
        ty = isSub ? a0.dy - a1.dy : a0.dy + a1.dy;
      }
      let bestIdx = -1, bestErr = Infinity;
      choices.forEach((ch, idx) => {
        for (const arr of ch.vectorGraph?.vectorArrows || []) {
          const err = Math.hypot(arr.dx - tx, arr.dy - ty);
          if (err < bestErr) { bestErr = err; bestIdx = idx; }
        }
      });
      if (bestIdx !== -1 && bestErr < 0.8) {
        return makeRadioPlan(bestIdx, choices, [`Vectơ kết quả có tọa độ (${roundToStr(tx, 1)}; ${roundToStr(ty, 1)}) → đáp án ${String.fromCharCode(65 + bestIdx)}.`]);
      }
    }
    return null;
  }

  function solveVectorAlgebra(info, slug) {
    const stem = getStemText(info);
    const vecs = extractNamedVectors(stem);
    const names = Object.keys(vecs);

    // 0. Parallelogram Grapher (`polygon`) + 2 numeric inputs (`\vec u + \vec w` OR `\vec u - \vec w`!)
    if (info?.grapher?.availableTypes?.includes('polygon') && names.length >= 2) {
      const [n1, n2] = [names[0], names[1]];
      const u = vecs[n1], w = vecs[n2];
      const normOp = normalizeLatexText(stem);
      const diffM = normOp.match(/\\(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?\s*-\s*\\(?:vec|overrightarrow)\s*\{?\s*([a-zA-Z])\s*\}?/);
      const isSub = Boolean(diffM) || /hiệu\s*\$?\\vec/i.test(stem);
      const firstV = (diffM && vecs[diffM[1]]) ? vecs[diffM[1]] : u;
      const secondRaw = (diffM && vecs[diffM[2]]) ? vecs[diffM[2]] : w;
      const secondV = isSub ? [-secondRaw[0], -secondRaw[1]] : secondRaw;
      const resV = [firstV[0] + secondV[0], firstV[1] + secondV[1]];
      const vertices = [[0, 0], firstV, resV, secondV];
      const range = info.grapher.range || [[-8, 8], [-8, 8]];
      const inputs = (info?.inputCount || 0) >= 2 ? [fmtCleanNum(resV[0]), fmtCleanNum(resV[1])] : [];
      return {
        ok: true,
        action: inputs.length > 0 ? 'multi_widget' : 'grapher',
        plotType: 'polygon',
        coords: vertices,
        range,
        grapher: { plotType: 'polygon', coords: vertices, range },
        inputs,
        steps: [
          `Quy tắc hình bình hành (${isSub ? 'hiệu' : 'tổng'}): 4 đỉnh ${JSON.stringify(vertices)}`,
          ...(inputs.length > 0 ? [`Tọa độ kết quả = (${inputs[0]}; ${inputs[1]})`] : [])
        ]
      };
    }

    // 1. Unit vector (`unit-vector`): supports BOTH multiple-choice radio AND dual expression inputs!
    if (slug === 'unit-vector' || /vectơ đơn vị|unit vector/i.test(stem)) {
      const v = vecs[names[0]];
      if (v) {
        const [vx, vy] = v;
        const magSq = vx * vx + vy * vy;
        const mag = Math.sqrt(magSq);
        if (mag > 1e-9 && info?.choices?.length >= 2) {
          const wantX = vx / mag, wantY = vy / mag;
          const hit = info.choices.findIndex((ch) => {
            const nc = normalizeLatexText(ch.content || ch.latex || ch.text || '').replace(/\$/g, '');
            const pairM = nc.match(/\(\s*([^;()]+?)\s*;\s*([^;()]+?)\s*\)/);
            if (!pairM) return false;
            const cx = evalNumericExpr(pairM[1]);
            const cy = evalNumericExpr(pairM[2]);
            return Number.isFinite(cx) && Number.isFinite(cy) && Math.abs(cx - wantX) < 1e-3 && Math.abs(cy - wantY) < 1e-3;
          });
          if (hit !== -1) {
            return makeRadioPlan(hit, info.choices, [`|v| = √${Math.round(magSq)} ⇒ vectơ đơn vị cùng hướng = (${vx}/√${Math.round(magSq)}; ${vy}/√${Math.round(magSq)}) → đáp án ${String.fromCharCode(65 + hit)}.`]);
          }
        }
        const sr = simplifySqrt(magSq);
        if (sr && sr.coeff > 0 && !(info?.choices?.length >= 2)) {
          const fmtComp = (c) => {
            if (c === 0) return '0';
            if (sr.rad === 1) return fracLatex(c, sr.coeff);
            const g = gcdInt(Math.abs(c), sr.coeff);
            const n = c / g, d = sr.coeff / g;
            const denStr = d === 1 ? `\\sqrt{${sr.rad}}` : `${d}\\sqrt{${sr.rad}}`;
            return n < 0 ? `-\\frac{${-n}}{${denStr}}` : `\\frac{${n}}{${denStr}}`;
          };
          const ux = fmtComp(vx), uy = fmtComp(vy);
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [ux, uy],
            expressions: [
              { latex: ux, keystrokes: root.KAVSolver?.latexToKeystrokes?.(ux) || [] },
              { latex: uy, keystrokes: root.KAVSolver?.latexToKeystrokes?.(uy) || [] }
            ],
            steps: [`|v| = ${sr.latex} ⇒ vectơ đơn vị = (${ux}; ${uy})`]
          };
        }
      }
    }

    // 2. Magnitude (`magnitude-of-vectors`: explicit vector, two endpoints A(x1;y1) B(x2;y2), or Graphie arrow!)
    // Guard: NEVER hijack `understanding-scalar-multiplication` (which gives `|\vec v| = 4` + matcher/2 inputs!)
    if (slug !== 'understanding-scalar-multiplication' && !info?.matcher &&
        (slug === 'magnitude-of-vectors' || (/độ dài của vectơ|\|\\(?:vec|overrightarrow)/i.test(stem) && !/\|\s*\\vec\s*\{?[a-z]\}?\s*\|\s*=\s*\d+/.test(normalizeLatexText(stem))))) {
      let v = vecs[names[0]] || null;
      if (!v) {
        const pts = Array.from(normalizeLatexText(stem).matchAll(/([A-Z])\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g))
          .map((m) => [Number(m[2]), Number(m[3])]);
        if (pts.length >= 2) v = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]];
      }
      if (!v) {
        const vgM = info?.vectorGraph || info?.vectorGraphs?.[0] || info?.graphieData;
        if (vgM?.vectorArrows?.length >= 1) {
          v = [Math.round(vgM.vectorArrows[0].dx), Math.round(vgM.vectorArrows[0].dy)];
        } else if (vgM?.closedCircles?.length >= 2) {
          const c0 = vgM.closedCircles[0], c1 = vgM.closedCircles[1];
          v = [Math.round(c1.x - c0.x), Math.round(c1.y - c0.y)];
        }
      }
      if (v) {
        const magSq = v[0] * v[0] + v[1] * v[1];
        if (Math.abs(magSq - Math.round(magSq)) < 1e-6) {
          const sr = simplifySqrt(Math.round(magSq));
          if (info?.choices?.length >= 2) {
            const hit = info.choices.findIndex((c) => Math.abs(evalNumericExpr(c.content || c.latex || c.text || '') - Math.sqrt(magSq)) < 0.05);
            if (hit !== -1) return makeRadioPlan(hit, info.choices, [`|u| = ${sr.latex} → đáp án ${String.fromCharCode(65 + hit)}.`]);
          }
          return makeExprPlan(sr.latex, [`|u| = √((${v[0]})² + (${v[1]})²) = √${Math.round(magSq)} = ${sr.latex}`]);
        }
        return makeNumericPlan(roundToStr(Math.sqrt(magSq), 2), [`|u| ≈ ${roundToStr(Math.sqrt(magSq), 2)}`]);
      }
    }

    // 3. Components of vector from endpoints A, B (`components_of_vectors`) — only for numeric/multi-input, NEVER radio error-analysis!
    if ((slug === 'components_of_vectors' || (/tọa độ của vectơ|toạ độ của vectơ/i.test(stem) && !info?.choices?.length)) && (info?.inputCount || 0) >= 1 && !info?.choices?.length) {
      const pts = [];
      for (const m of normalizeLatexText(stem).matchAll(/([A-Z])\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)) {
        pts.push({ name: m[1], x: Number(m[2]), y: Number(m[3]) });
      }
      if (pts.length >= 2) {
        const arrowM = stem.match(/\\overrightarrow\{([A-Z])([A-Z])\}/);
        const start = arrowM ? (pts.find((p) => p.name === arrowM[1]) || pts[0]) : pts[0];
        const end = arrowM ? (pts.find((p) => p.name === arrowM[2]) || pts[1]) : pts[1];
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [fmtCleanNum(end.x - start.x), fmtCleanNum(end.y - start.y)],
          steps: [`${start.name}→${end.name} = (${end.x - start.x}; ${end.y - start.y})`]
        };
      }
      const vg = info?.vectorGraphs?.[0] || info?.graphieData;
      // Prefer exact labeled endpoint dots (A, B) so \overrightarrow{AB} vs \overrightarrow{BA} direction is always exact!
      if (vg?.closedCircles?.length >= 2 && vg?.letterLabels?.length >= 2) {
        const ptsByName = {};
        for (const lbl of vg.letterLabels) {
          let bestDot = null, bestD = Infinity;
          for (const c of vg.closedCircles) {
            const d = Math.hypot(c.x - lbl.x, c.y - lbl.y);
            if (d < bestD && d < 1.8) { bestD = d; bestDot = c; }
          }
          if (bestDot) ptsByName[lbl.name] = bestDot;
        }
        const arrowM = stem.match(/\\overrightarrow\{([A-Z])([A-Z])\}/);
        const start = arrowM ? ptsByName[arrowM[1]] : Object.values(ptsByName)[0];
        const end = arrowM ? ptsByName[arrowM[2]] : Object.values(ptsByName)[1];
        if (start && end) {
          const dx = Math.round(end.x - start.x);
          const dy = Math.round(end.y - start.y);
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [String(dx), String(dy)],
            steps: [`Từ đồ thị: điểm đầu (${start.x}; ${start.y}), điểm cuối (${end.x}; ${end.y}) ⇒ tọa độ vectơ = (${dx}; ${dy}).`]
          };
        }
      }
      if (vg?.vectorArrows?.length >= 1) {
        const a = vg.vectorArrows[0];
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [String(Math.round(a.dx)), String(Math.round(a.dy))],
          steps: [`Đọc tọa độ mũi tên trên mặt phẳng: (${Math.round(a.dx)}; ${Math.round(a.dy)})`]
        };
      }
    }

    // 3b. Vector addition/subtraction graphical error analysis (`adding_vectors` & `graphically-adding-and-subtracting-vectors` Template B!)
    if ((slug === 'adding_vectors' || slug === 'graphically-adding-and-subtracting-vectors' ||
         (/cộng|trừ|tổng|hiệu/i.test(stem) && /sai|lỗi|đúng|bước/i.test(stem))) &&
        info?.choices?.length >= 2 && (info?.vectorGraphs?.[0]?.vectorArrows?.length >= 3 || info?.graphieData?.vectorArrows?.length >= 3)) {
      const vg = info.vectorGraphs?.[0] || info.graphieData;
      const arrows = vg.vectorArrows || [];
      const uArr = arrows.find((a) => /\\vec\s*\{?u\}?(?!\s*[+-])/.test(a.label || '') || a.stroke === '#0c7f99');
      const wArr = arrows.find((a) => /\\vec\s*\{?w\}?(?!\s*[+-])/.test(a.label || '') || a.stroke === '#a75a05');
      const rArr = arrows.find((a) => /[+-]/.test(a.label || '') || a.stroke === '#000');
      if (uArr && wArr && rArr) {
        const isSub = /-|hiệu|trừ/.test(rArr.label || '') || /hiệu|\\vec\s*\{?u\}?\s*-\s*\\vec/.test(stem);
        const ux = Math.round(uArr.dx), uy = Math.round(uArr.dy);
        const wx = Math.round(wArr.dx), wy = Math.round(wArr.dy);
        const rx = Math.round(rArr.dx), ry = Math.round(rArr.dy);
        const ex = isSub ? ux - wx : ux + wx;
        const ey = isSub ? uy - wy : uy + wy;
        const isCorrect = Math.abs(rx - ex) <= 0.4 && Math.abs(ry - ey) <= 0.4;
        const isReversed = Math.abs(rx + ex) <= 0.4 && Math.abs(ry + ey) <= 0.4;
        const tailsTogether = Math.hypot(uArr.tail[0] - wArr.tail[0], uArr.tail[1] - wArr.tail[1]) < 0.45;
        const headToTail = Math.hypot(uArr.head[0] - wArr.tail[0], uArr.head[1] - wArr.tail[1]) < 0.45 ||
          Math.hypot(wArr.head[0] - uArr.tail[0], wArr.head[1] - uArr.tail[1]) < 0.45;
        const hit = info.choices.findIndex((ch) => {
          const t = (ch.text || ch.content || '').toLowerCase();
          if (isCorrect) return /không.*sai|làm đúng|hoàn toàn đúng|chính xác/i.test(t);
          if (isReversed && /ngược hướng|đảo ngược|chiều ngược|đầu.*cuối|điểm đầu.*điểm cuối|hướng/i.test(t)) return true;
          if (!isSub && tailsTogether && /chung điểm đầu|không.*đầu nối đuôi|nối đuôi|điểm cuối.*điểm đầu|quy tắc|bước 1/i.test(t)) return true;
          if (isSub && headToTail && /cộng|đầu nối đuôi|chung điểm đầu|bước 1/i.test(t)) return true;
          return false;
        });
        if (hit !== -1) {
          return makeRadioPlan(hit, info.choices, [
            `Phân tích hình vẽ: u=(${ux};${uy}), w=(${wx};${wy}), vẽ=(${rx};${ry}), chuẩn=(${ex};${ey}) → ${isCorrect ? 'Đúng' : isReversed ? 'Ngược chiều' : 'Sai cách đặt vectơ'}.`
          ]);
        }
      }
    }

    // 3c. Two-student algebraic/parallelogram error analysis (e.g. `Bảo đã cộng...` vs `Bá đã cộng...`)
    if (names.length >= 2 && info?.choices?.length >= 2 && /đã làm sai|ai.*sai|không giống nhau/i.test(stem)) {
      const [u, w] = [vecs[names[0]], vecs[names[1]]];
      const isSub = /hiệu|bớt|\\vec\s*\{?[a-z]+\}?\s*-/i.test(stem);
      const ex = isSub ? u[0] - w[0] : u[0] + w[0];
      const ey = isSub ? u[1] - w[1] : u[1] + w[1];
      const normStem = normalizeLatexText(stem);
      const studentClaims = [];
      for (const m of stem.matchAll(/([A-ZÀ-Ỹ][a-zà-ỹ]{1,15})\s+đã\s+(?:cộng|trừ|tính|làm)([\s\S]*?)(?=(?:[A-ZÀ-Ỹ][a-zà-ỹ]{1,15}\s+đã\s+|Vì kết quả|\[\[☃|$))/g)) {
        const sName = m[1];
        const body = normalizeLatexText(m[2]);
        const pairs = Array.from(body.matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g))
          .map((pm) => [Number(pm[1]), Number(pm[2])]);
        if (pairs.length > 0) {
          const [cx, cy] = pairs[pairs.length - 1];
          const ok = Math.abs(cx - ex) < 0.25 && Math.abs(cy - ey) < 0.25;
          studentClaims.push({ name: sName, ok, claimed: [cx, cy] });
        }
      }
      if (studentClaims.length >= 2) {
        const wrongOnes = studentClaims.filter((s) => !s.ok);
        let hit = -1;
        if (wrongOnes.length === studentClaims.length) {
          hit = info.choices.findIndex((c) => /cả hai|cả\s*2|tất cả/i.test(c.text || c.content || ''));
        } else if (wrongOnes.length === 0) {
          hit = info.choices.findIndex((c) => /không ai|cả hai đều đúng/i.test(c.text || c.content || ''));
        } else if (wrongOnes.length === 1) {
          const nm = wrongOnes[0].name.toLowerCase();
          hit = info.choices.findIndex((c) => (c.text || c.content || '').toLowerCase().includes(nm) && !/cả hai/i.test(c.text || c.content || ''));
        }
        if (hit !== -1) {
          return makeRadioPlan(hit, info.choices, [
            `Tổng/hiệu đúng: (${fmtCleanNum(ex)}; ${fmtCleanNum(ey)}). Sai: ${wrongOnes.map((s) => `${s.name} (${s.claimed.join(';')})`).join(', ') || 'không có'} → đáp án ${String.fromCharCode(65 + hit)}.`
          ]);
        }
      }
    }

    // 4. Scalar multiplication + Matcher (`understanding-scalar-multiplication`)
    if (slug === 'understanding-scalar-multiplication' || info?.matcher || /\|\\vec\s*\{?\s*[a-z]\s*\}?\s*\|\s*=\s*\d+[\s\S]*?\([^)]*x\s*[;,]/i.test(normalizeLatexText(stem))) {
      const magM = normalizeLatexText(stem).match(/\|\\vec\s*\{?\s*([a-z])\s*\}?\s*\|\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
      if (magM) {
        const baseMag = Number(magM[2]);
        const scalars = [];
        for (const m of normalizeLatexText(stem).matchAll(/\\vec\s*\{?\s*([a-z])\s*\}?\s*=\s*\(\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})?)\s*x\s*[;,]/gi)) {
          if (m[1] === magM[1]) continue; // Skip base vector `\vec v = (x; y)` itself!
          const rawK = m[2].trim();
          const k = rawK === '' || rawK === '+' ? 1 : rawK === '-' ? -1 : parseMathNumber(rawK);
          if (Number.isFinite(k)) scalars.push({ name: m[1], k, mag: Math.abs(k) * baseMag });
        }
        const inputs = scalars.map((s) => fmtCleanNum(s.mag));
        let matcherPlan = null;
        if (info?.matcher?.rightVectorGraphs?.length && info.matcher.left?.length) {
          // Match each left vector by relative length & sign (direction vs base vector v)
          const rArrs = info.matcher.rightVectorGraphs.map((vg, i) => ({
            idx: i,
            hash: info.matcher.rightHashes?.[i] || info.matcher.right?.[i] || '',
            arrow: vg?.vectorArrows?.[0] || null
          })).filter((x) => x.arrow);
          if (rArrs.length === info.matcher.left.length) {
            const allVecs = [{ name: magM[1], k: 1 }, ...scalars];
            // Match BOTH relative length AND direction (k > 0 vs k < 0) so opposite vectors with equal |k| NEVER swap!
            const assigned = {};
            const usedArrowIdxs = new Set();
            // Partition right arrows into two opposite ray groups relative to arrow 0
            const refA = rArrs[0].arrow;
            const grpPos = [], grpNeg = [];
            for (const ra of rArrs) {
              const dot = ra.arrow.dx * refA.dx + ra.arrow.dy * refA.dy;
              if (dot >= 0) grpPos.push(ra);
              else grpNeg.push(ra);
            }
            const vecPos = allVecs.filter((v) => v.k > 0).sort((a, b) => Math.abs(a.k) - Math.abs(b.k));
            const vecNeg = allVecs.filter((v) => v.k < 0).sort((a, b) => Math.abs(a.k) - Math.abs(b.k));
            grpPos.sort((a, b) => a.arrow.len - b.arrow.len);
            grpNeg.sort((a, b) => a.arrow.len - b.arrow.len);
            // Determine whether grpPos corresponds to vecPos or vecNeg by count & length-ratio match
            const ratioErr = (arrs, vs) => {
              if (arrs.length !== vs.length) return Infinity;
              if (arrs.length <= 1) return 0;
              let err = 0;
              for (let i = 1; i < arrs.length; i++) {
                err += Math.abs((arrs[i].arrow.len / (arrs[0].arrow.len || 1)) - (Math.abs(vs[i].k) / Math.abs(vs[0].k)));
              }
              return err;
            };
            const directOk = grpPos.length === vecPos.length && grpNeg.length === vecNeg.length;
            const swapOk = grpPos.length === vecNeg.length && grpNeg.length === vecPos.length;
            let pairPos = grpPos, pairNeg = grpNeg;
            if (directOk && swapOk) {
              // Both counts equal: disambiguate using cross-group length ratio (e.g. |k|=1 vs |k|=2)
              const baseLenD = grpPos[0]?.arrow.len / Math.abs(vecPos[0]?.k || 1);
              const errD = grpNeg.reduce((s, a, i) => s + Math.abs(a.arrow.len / baseLenD - Math.abs(vecNeg[i].k)), 0) + ratioErr(grpPos, vecPos) + ratioErr(grpNeg, vecNeg);
              const baseLenS = grpNeg[0]?.arrow.len / Math.abs(vecPos[0]?.k || 1);
              const errS = grpPos.reduce((s, a, i) => s + Math.abs(a.arrow.len / baseLenS - Math.abs(vecNeg[i].k)), 0) + ratioErr(grpNeg, vecPos) + ratioErr(grpPos, vecNeg);
              if (errS < errD) { pairPos = grpNeg; pairNeg = grpPos; }
            } else if (!directOk && swapOk) {
              pairPos = grpNeg; pairNeg = grpPos;
            }
            if (pairPos.length === vecPos.length && pairNeg.length === vecNeg.length) {
              vecPos.forEach((sv, i) => { assigned[sv.name] = pairPos[i].hash; usedArrowIdxs.add(pairPos[i].idx); });
              vecNeg.forEach((sv, i) => { assigned[sv.name] = pairNeg[i].hash; usedArrowIdxs.add(pairNeg[i].idx); });
            } else {
              const byLen = [...rArrs].sort((a, b) => a.arrow.len - b.arrow.len);
              const sortedK = [...allVecs].sort((a, b) => Math.abs(a.k) - Math.abs(b.k));
              sortedK.forEach((sv, idx) => { assigned[sv.name] = byLen[idx].hash; });
            }
            const rightOrder = info.matcher.left.map((lTxt) => {
              const nm = extractArrowLetter(lTxt);
              return assigned[nm] || '';
            });
            if (rightOrder.every(Boolean)) matcherPlan = { rightOrder };
          }
        }
        if (inputs.length > 0) {
          return {
            ok: true,
            action: 'multi_widget',
            inputs,
            matcher: matcherPlan,
            steps: [`Độ dài sau nhân vô hướng: ${inputs.join(', ')}`]
          };
        }
      }
    }

    // 5. Combined / Adding / Subtracting / Scaling algebraic vector operations
    if (names.length >= 1) {
      // Check Graphie radio scaling (`scaling_vectors` Template A: origin -> B, find k*v among A..F)
      const vg = info?.vectorGraphs?.[0] || info?.graphieData;
      if (info?.choices?.length >= 3 && vg?.closedCircles?.length && vg?.letterLabels?.length) {
        const ptM = stem.match(/điểm cuối là điểm\s*\$?([A-Z])\$?/i);
        const scM = normalizeLatexText(stem).match(/([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\\vec/);
        if (ptM && scM) {
          const k = parseMathNumber(scM[1]);
          const ptsByName = {};
          for (const lbl of vg.letterLabels) {
            let bestDot = null, bestD = Infinity;
            for (const c of vg.closedCircles) {
              const d = Math.hypot(c.x - lbl.x, c.y - lbl.y);
              if (d < bestD && d < 1.5) { bestD = d; bestDot = c; }
            }
            if (bestDot) ptsByName[lbl.name] = bestDot;
          }
          const basePt = ptsByName[ptM[1]];
          if (basePt && Number.isFinite(k)) {
            const tx = basePt.x * k, ty = basePt.y * k;
            let bestName = '', bestD = Infinity;
            for (const [nm, p] of Object.entries(ptsByName)) {
              const d = Math.hypot(p.x - tx, p.y - ty);
              if (d < bestD) { bestD = d; bestName = nm; }
            }
            const hit = info.choices.findIndex((c) => new RegExp(`^\\$?${bestName}\\$?$`).test((c.content || c.text || '').trim()));
            if (hit !== -1) return makeRadioPlan(hit, info.choices, [`${k}·(${basePt.x}; ${basePt.y}) = (${tx}; ${ty}) → điểm ${bestName}.`]);
          }
        }
      }

      // Extract target linear combination expression containing `\vec` (e.g. `3\vec u - 2\vec v = (` or `Tính $3\vec u - 2\vec v$`)
      const norm = normalizeLatexText(stem);
      const exprM = norm.match(/\$\s*([^$=,\n]*\\vec\s*\{?[a-zA-Z]\}?[^$=,\n]*?)\s*=\s*\(\s*\$?\s*\[\[/i) ||
        norm.match(/(?:Tính|Tìm)\s*\$([^$=]+\\vec[^$=]+?)(?:\s*=|\$)/i) ||
        norm.match(/([^=,\n$]*\\vec\s*\{?[a-zA-Z]\}?[^=,\n$]*?)\s*=\s*\(\s*\[\[/i);
      if (exprM) {
        const expr = exprM[1];
        // Evaluate X component and Y component by substituting each \vec{name} with its x / y value!
        const evalComp = (axis) => {
          let e = expr;
          for (const [nm, [vx, vy]] of Object.entries(vecs)) {
            const val = axis === 0 ? vx : vy;
            e = e.replace(new RegExp(`\\\\vec\\s*\\{?\\s*${nm}\\s*\\}?`, 'g'), `*(${val})`);
          }
          e = e.replace(/^\s*\*/, '').replace(/([+\-(])\s*\*/g, '$1');
          return evalNumericExpr(e);
        };
        const rx = evalComp(0), ry = evalComp(1);
        if (Number.isFinite(rx) && Number.isFinite(ry)) {
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [fmtCleanNum(rx), fmtCleanNum(ry)],
            steps: [`Tính tọa độ vectơ: (${fmtCleanNum(rx)}; ${fmtCleanNum(ry)})`]
          };
        }
      }
      // Fallback: simple u + w or u - w or k*v
      if (names.length >= 2) {
        const [u, w] = [vecs[names[0]], vecs[names[1]]];
        const isSub = /hiệu|\\vec\s*\{?[a-z]\}?\s*-/i.test(stem);
        const rx = isSub ? u[0] - w[0] : u[0] + w[0];
        const ry = isSub ? u[1] - w[1] : u[1] + w[1];
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [fmtCleanNum(rx), fmtCleanNum(ry)],
          steps: [`${isSub ? 'Hiệu' : 'Tổng'} hai vectơ = (${fmtCleanNum(rx)}; ${fmtCleanNum(ry)})`]
        };
      }
    }
    return null;
  }

  // =========================================================================
  // 7. CHAPTER 5: Thống kê mẫu số liệu không ghép nhóm (13 exercises)
  // =========================================================================
  function calcMean(arr) { return arr.reduce((a, b) => a + b, 0) / arr.length; }
  function calcMedian(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length;
    if (n === 0) return NaN;
    return n % 2 === 1 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
  function calcMode(arr) {
    const freq = new Map();
    for (const v of arr) freq.set(v, (freq.get(v) || 0) + 1);
    let bestV = arr[0], bestC = -1;
    for (const [v, c] of freq.entries()) {
      if (c > bestC) { bestC = c; bestV = v; }
    }
    return bestV;
  }
  function calcIQR(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length;
    if (n < 4) return NaN;
    const mid = Math.floor(n / 2);
    const lower = s.slice(0, mid);
    const upper = n % 2 === 1 ? s.slice(mid + 1) : s.slice(mid);
    return calcMedian(upper) - calcMedian(lower);
  }
  function calcVariance(arr, isSample = false) {
    const n = arr.length;
    if (n < (isSample ? 2 : 1)) return NaN;
    const m = calcMean(arr);
    const ss = arr.reduce((acc, x) => acc + (x - m) ** 2, 0);
    return ss / (isSample ? n - 1 : n);
  }

  function extractUngroupedDataset(info) {
    const stem = getStemText(info);
    // 1. Sorter cards directly give the exact numbers!
    if (info?.sorter?.cards?.length >= 3) {
      const nums = info.sorter.cards.map(parseMathNumber);
      if (nums.every(Number.isFinite)) return { data: nums, source: 'sorter' };
    }
    // 2. Dot plot or bar chart from alt text
    for (const alt of getAllAlts(info)) {
      const dp = extractDotPlotFromAlt(alt);
      if (dp) return { data: dp, source: 'dotplot_alt' };
      const bc = extractBarChartFromAlt(alt);
      if (bc) {
        const known = bc.filter((e) => !e.missing && Number.isFinite(e.val)).map((e) => e.val);
        const hasMissing = bc.some((e) => e.missing);
        return { data: known, totalCount: bc.length, hasMissing, source: 'barchart_alt' };
      }
      const hg = extractHistogramFromAlt(alt);
      if (hg) return { histogram: hg, source: 'histogram_alt' };
    }
    // 3. Markdown table (supports vertical label->value, vertical value->frequency, AND horizontal 2-row tables!)
    const tbl = extractMarkdownTable(stem);
    if (tbl) {
      // 3a. Horizontal 2-row table (e.g. row 0 = values/labels, row 1 = values/frequencies)
      if (tbl.length === 2 && tbl[0].length >= 4) {
        const r0Nums = tbl[0].slice(1).map(parseMathNumber);
        const r1Nums = tbl[1].slice(1).map(parseMathNumber);
        const isFreqRow = /tần số|số lần|số lượng|số (?:học sinh|người|ngày|cây|nhà|xe|chiếc|bạn|gia đình)|frequency|count/i.test(tbl[1][0]);
        if (isFreqRow && r0Nums.every(Number.isFinite) && r1Nums.every((f) => Number.isInteger(f) && f >= 0 && f <= 200)) {
          const expanded = [];
          for (let c = 0; c < r0Nums.length; c++) {
            for (let k = 0; k < r1Nums[c]; k++) expanded.push(r0Nums[c]);
          }
          if (expanded.length >= 2) return { data: expanded, source: 'freq_table_horiz' };
        }
        const known = [];
        let miss = 0;
        for (const cell of tbl[1].slice(1)) {
          if (/\?|không xác định|^[a-zA-Z]$/.test(cell.replace(/\$/g, '').trim())) { miss++; continue; }
          const v = parseMathNumber(cell);
          if (Number.isFinite(v)) known.push(v);
        }
        if (known.length >= 2) return { data: known, totalCount: known.length + miss, hasMissing: miss > 0, source: 'table_horiz' };
      }
      // 3b. Vertical frequency table (col 0 = numeric values, col 1 = integer frequencies with frequency header)
      const hdrLast = (tbl[0][tbl[0].length - 1] || '').toLowerCase();
      const col0Nums = tbl.slice(1).map((r) => parseMathNumber(r[0]));
      const colLastNums = tbl.slice(1).map((r) => parseMathNumber(r[r.length - 1]));
      const looksFreqTable = tbl[0].length === 2 &&
        col0Nums.length >= 2 && col0Nums.every(Number.isFinite) &&
        colLastNums.every((f) => Number.isInteger(f) && f >= 0 && f <= 200) &&
        /tần số|số lần|số lượng|số (?:học sinh|người|ngày|cây|nhà|xe|chiếc|bạn|gia đình|công nhân|cửa hàng)|frequency|count/i.test(hdrLast) &&
        !/khu vực|tên|người chơi|bạn|tháng|năm|ngày|lớp|đội|nhóm|thành phố/i.test((tbl[0][0] || '').toLowerCase());
      if (looksFreqTable) {
        const expanded = [];
        for (let i = 0; i < col0Nums.length; i++) {
          for (let k = 0; k < colLastNums[i]; k++) expanded.push(col0Nums[i]);
        }
        if (expanded.length >= 2) return { data: expanded, source: 'freq_table' };
      }
      // 3c. Standard vertical table (col 0 = category/name, last col = numeric value)
      const nums = [];
      let missingCount = 0;
      for (let r = 1; r < tbl.length; r++) {
        const lastCell = tbl[r][tbl[r].length - 1];
        if (/\?|không xác định|^[a-zA-Z]$/.test(lastCell.replace(/\$/g, '').trim())) { missingCount++; continue; }
        const v = parseMathNumber(lastCell);
        if (Number.isFinite(v)) nums.push(v);
      }
      if (nums.length >= 2) {
        return { data: nums, totalCount: nums.length + missingCount, hasMissing: missingCount > 0, source: 'table' };
      }
    }
    // 4. Inline comma/semicolon-separated list inside $...$ (strip \qquad/\quad/\enspace/\large/\small first!)
    // Preserve comma list separators before normalizeLatexText merges `8,10` -> `8.10`!
    const preListStr = String(stem || '')
      .replace(/\{,\}/g, '.')
      .replace(/\\(?:qquad|quad|enspace|thickspace|thinspace|medspace|Large|large|small|normalsize|displaystyle)(?![a-zA-Z])/g, ' ')
      .replace(/\\[,;:!]/g, ' ');
    const listM = preListStr.match(/\$\s*([+-]?\d+(?:\.\d+)?(?:\s*[,;]\s*(?:[+-]?\d+(?:\.\d+)?|\?|[a-zA-Z])){2,})\s*\$/);
    if (listM) {
      const toks = listM[1].split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      const nums = toks.map(Number).filter(Number.isFinite);
      const hasMissing = toks.some((t) => /^\?$|^[a-zA-Z]$/.test(t));
      if (nums.length >= 2) return { data: nums, totalCount: hasMissing ? toks.length : null, hasMissing, source: 'inline_list' };
    }
    // 4b. Contiguous sequence of separately `$`-wrapped numbers: `$8$, $10$, $10$, $6$`
    const seqM = preListStr.match(/\$[+-]?\d+(?:\.\d+)?\$(?:\s*(?:,|;|và)\s*(?:\$[+-]?\d+(?:\.\d+)?\$|\$[a-zA-Z]\$|\?)){2,}/);
    if (seqM) {
      const toks = Array.from(seqM[0].matchAll(/\$([+-]?\d+(?:\.\d+)?|[a-zA-Z])\$|\?/g)).map((m) => m[1] || '?');
      const nums = toks.map(Number).filter(Number.isFinite);
      const hasMissing = toks.some((t) => /^\?$|^[a-zA-Z]$/.test(t));
      if (nums.length >= 2) return { data: nums, totalCount: hasMissing ? toks.length : null, hasMissing, source: 'inline_seq' };
    }
    const norm = normalizeLatexText(stem);
    // 5a. Graphie pictograph chart (with optional legend unit SVG in info.vectorGraphs!)
    const allVgs = Array.isArray(info?.vectorGraphs) && info.vectorGraphs.length > 0
      ? info.vectorGraphs
      : (info?.vectorGraph ? [info.vectorGraph] : (info?.graphieData ? [info.graphieData] : []));
    const picVg = allVgs.find((g) => g?.pictograph?.counts?.length >= 2);
    if (picVg) {
      const legVg = allVgs.find((g) => g?.pictographLegend?.unit > 0);
      const unit = legVg ? legVg.pictographLegend.unit : 1;
      const vals = picVg.pictograph.counts.map((c) => c * unit);
      return { data: vals, source: 'graphie_pictograph' };
    }
    // 5b. Graphie vector dot-plot (calibrated against numeric x-axis tick labels!) / bar-chart reconstruction
    const vg = allVgs.find((g) => !g?.pictographLegend && (g?.closedCircles?.length >= 3 || g?.shadedPolygons?.length >= 3)) || allVgs[0];
    if (vg?.closedCircles?.length >= 3) {
      const numTicks = (vg.rawLabels || [])
        .map((l) => {
          const cl = String(l.content || '').replace(/\\small|\\large|\\llap|\\text\{|\}|\$/g, '').replace(/\{,\}/g, '.').replace(/,/g, '.').trim();
          return { x: Number(l.x), y: Number(l.y), v: /^[+-]?\d+(?:\.\d+)?$/.test(cl) ? Number(cl) : NaN };
        })
        .filter((l) => Number.isFinite(l.x) && Number.isFinite(l.y) && Number.isFinite(l.v));
      // Pick the largest horizontal row of numeric x-axis tick labels
      let bestTickRow = [];
      for (const t of numTicks) {
        const row = numTicks.filter((o) => Math.abs(o.y - t.y) < 0.25).sort((a, b) => a.x - b.x);
        if (row.length > bestTickRow.length) bestTickRow = row;
      }
      const t0 = bestTickRow[0], t1 = bestTickRow[bestTickRow.length - 1];
      const useScale = bestTickRow.length >= 2 && Math.abs(t1.x - t0.x) > 0.1 && Math.abs(t1.v - t0.v) > 1e-6;
      const xs = vg.closedCircles.map((c) => {
        const rx = Number(c.rawX ?? c.x);
        const mapped = useScale ? (t0.v + ((rx - t0.x) * (t1.v - t0.v)) / (t1.x - t0.x)) : rx;
        return Math.round(mapped * 4) / 4;
      });
      return { data: xs, source: 'graphie_dots' };
    }
    if (vg?.shadedPolygons?.length >= 3) {
      const heights = vg.shadedPolygons.map((sp) => {
        const ys = sp.poly.map((p) => p[1]);
        return Math.round((Math.max(...ys) - Math.min(...ys)) * 10) / 10;
      }).filter((h) => h > 0);
      if (heights.length >= 3) return { data: heights, source: 'graphie_bars' };
    }
    // 6. Prose numbers fallback (at least 3 `$n$` tokens)
    const proseNums = Array.from(norm.matchAll(/\$([+-]?\d+(?:\.\d+)?)\$/g)).map((m) => Number(m[1]));
    if (proseNums.length >= 3) return { data: proseNums, source: 'prose' };
    return null;
  }

  function solveStatsCh5(info, slug) {
    const stem = getStemText(info);
    const low = stem.toLowerCase();
    const choices = info?.choices || [];

    // 1. Visual standard deviation (vertical sorter of 3 dot-plot SVGs)
    if ((slug === 'visual-standard-deviation' || info?.sorter?.cardAlts?.some((a) => /dot plot/i.test(a)) || info?.sorter?.cardVectorGraphs?.some((g) => g?.closedCircles?.length >= 2)) && (info?.sorter?.cardAlts?.length || info?.sorter?.cardVectorGraphs?.length || info?.sorter?.cards?.length)) {
      const nCards = Math.max(info.sorter.cardAlts?.length || 0, info.sorter.cardVectorGraphs?.length || 0, info.sorter.cards?.length || 0);
      const extractDotPlotFromSvg = (vg) => {
        const dots = Array.isArray(vg?.closedCircles) ? vg.closedCircles : [];
        if (dots.length < 2) return null;
        const axisLbls = (vg.rawLabels || [])
          .map((l) => ({ x: Number(l.x), v: Number(String(l.content || '').replace(/,/g, '.').trim()) }))
          .filter((l) => Number.isFinite(l.x) && Number.isFinite(l.v))
          .sort((a, b) => a.x - b.x);
        const l0 = axisLbls[0];
        const l1 = axisLbls[axisLbls.length - 1];
        const useScale = l0 && l1 && Math.abs(l1.x - l0.x) > 0.1;
        return dots.map((d) => {
          const rx = Number(d.rawX ?? d.x);
          return useScale ? l0.v + ((rx - l0.x) * (l1.v - l0.v)) / (l1.x - l0.x) : rx;
        }).filter(Number.isFinite);
      };
      const sds = Array.from({ length: nCards }, (_, idx) => {
        const alt = info.sorter.cardAlts?.[idx] || '';
        const dpSvg = extractDotPlotFromSvg(info.sorter.cardVectorGraphs?.[idx]);
        const dpAlt = !dpSvg ? extractDotPlotFromAlt(alt) : null;
        const dp = dpSvg || dpAlt;
        const sd = dp ? Math.sqrt(calcVariance(dp, false)) : NaN;
        return { idx, sd, key: info.sorter.cardHashes?.[idx] || info.sorter.cards?.[idx] || '' };
      });
      if (sds.length >= 2 && sds.every((x) => Number.isFinite(x.sd) && x.key)) {
        const desc = /lớn nhất.*nhỏ nhất|giảm dần|largest.*smallest/i.test(low);
        sds.sort((a, b) => (desc ? b.sd - a.sd : a.sd - b.sd));
        return {
          ok: true,
          action: 'sorter',
          targetOrder: sds.map((x) => x.key),
          steps: [`Độ lệch chuẩn các biểu đồ: ${sds.map((x) => roundToStr(x.sd, 2)).join(' → ')}`]
        };
      }
    }

    // 2. Effects of shifting/adding/removing a data point (`effects-of-shifting-adding-removing-data-point`)
    if (slug === 'effects-of-shifting-adding-removing-data-point' || (/số trung bình.*trung vị|trung bình.*trung vị/i.test(low) && /tăng|giảm|không đổi/i.test(choices.map((c) => c.text || c.content).join(' ')))) {
      const matchMeanMedChoice = (dMean, dMed, explain) => {
        const hit = choices.findIndex((ch) => {
          const t = (ch.text || ch.content || '').toLowerCase();
          const wantText = (d, kw) => {
            const seg = t.split(/[,;.]/).find((p) => p.includes(kw)) || t;
            if (d === 'up') return /tăng/.test(seg) && !/giảm|không đổi|giữ nguyên/.test(seg);
            if (d === 'down') return /giảm/.test(seg) && !/tăng|không đổi|giữ nguyên/.test(seg);
            return /không đổi|giữ nguyên|như cũ/.test(seg);
          };
          if (dMean === dMed && /cả hai|cả số trung bình(?: cộng)? và trung vị/.test(t)) {
            return dMean === 'up' ? /tăng/.test(t) : dMean === 'down' ? /giảm/.test(t) : /không đổi|giữ nguyên/.test(t);
          }
          return wantText(dMean, 'trung bình') && wantText(dMed, 'trung vị');
        });
        return hit !== -1 ? makeRadioPlan(hit, choices, [explain]) : null;
      };

      const ds = extractUngroupedDataset(info);
      const normStem = normalizeLatexText(stem);
      if (ds?.data?.length >= 3 && ds.source !== 'prose' && choices.length >= 2) {
        const oldData = [...ds.data];
        let newData = null;
        const modSentence = (normStem.split(/(?=nếu|khi|giả sử)/i).slice(1).join(' ') || normStem);
        const repM = modSentence.match(/(?:từ|đang là|bằng)\s*\$?([+-]?\d+(?:\.\d+)?)\$?\s*(?:thành|lên|xuống|sang)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const addM = modSentence.match(/(?:thêm|bổ sung)[^.\n]*?\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const remM = modSentence.match(/(?:bỏ|loại bỏ|xóa)[^.\n]*?\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        if (repM) {
          const fromV = Number(repM[1]), toV = Number(repM[2]);
          const idx = oldData.findIndex((x) => Math.abs(x - fromV) < 1e-6);
          if (idx !== -1) { newData = [...oldData]; newData[idx] = toV; }
        } else if (/(?:bỏ|loại bỏ|xóa)[^.\n]*(?:lớn nhất|cao nhất|nhiều nhất)/i.test(modSentence)) {
          const mx = Math.max(...oldData);
          const idx = oldData.findIndex((x) => Math.abs(x - mx) < 1e-6);
          if (idx !== -1) { newData = [...oldData]; newData.splice(idx, 1); }
        } else if (/(?:bỏ|loại bỏ|xóa)[^.\n]*(?:nhỏ nhất|thấp nhất|ít nhất)/i.test(modSentence)) {
          const mn = Math.min(...oldData);
          const idx = oldData.findIndex((x) => Math.abs(x - mn) < 1e-6);
          if (idx !== -1) { newData = [...oldData]; newData.splice(idx, 1); }
        } else if (remM) {
          const rmV = Number(remM[1]);
          const idx = oldData.findIndex((x) => Math.abs(x - rmV) < 1e-6);
          if (idx !== -1) { newData = [...oldData]; newData.splice(idx, 1); }
        } else if (addM) {
          newData = [...oldData, Number(addM[1])];
        }
        if (newData && newData.length >= 2) {
          const mOld = calcMean(oldData), mNew = calcMean(newData);
          const medOld = calcMedian(oldData), medNew = calcMedian(newData);
          const dir = (a, b) => (b > a + 1e-7 ? 'up' : b < a - 1e-7 ? 'down' : 'same');
          const res = matchMeanMedChoice(dir(mOld, mNew), dir(medOld, medNew), `TB: ${roundToStr(mOld, 2)} → ${roundToStr(mNew, 2)}, TV: ${roundToStr(medOld, 2)} → ${roundToStr(medNew, 2)}.`);
          if (res) return res;
        }
      }
      // Range-extreme word-problem reasoning (e.g. "đạt từ 120 đến 300 điểm ... ván đạt 300 điểm tăng lên / nhân đôi / thành 600")
      const rngM = normStem.match(/từ\s*\$?([+-]?\d+(?:\.\d+)?)\$?\s*(?:đến|tới)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
      if (rngM && choices.length >= 2) {
        const loV = Number(rngM[1]), hiV = Number(rngM[2]);
        const afterRng = normStem.slice(rngM.index + rngM[0].length).toLowerCase();
        const mentionsMax = afterRng.includes(String(hiV)) || /lớn nhất|cao nhất|nhiều nhất/.test(afterRng);
        const mentionsMin = afterRng.includes(String(loV)) || /nhỏ nhất|thấp nhất|ít nhất/.test(afterRng);
        const incCues = /gấp đôi|nhân đôi|tăng thêm|tăng lên|cộng thêm|cao hơn|lớn hơn|thành\s*\$?\d+/i.test(afterRng);
        const decCues = /giảm đi|giảm xuống|chia đôi|bớt đi|nhỏ hơn|thấp hơn/i.test(afterRng);
        if (mentionsMax && incCues && !decCues) {
          const res = matchMeanMedChoice('up', 'same', `Tăng giá trị lớn nhất (${hiV}) ⇒ trung bình tăng, trung vị không đổi.`);
          if (res) return res;
        }
        if (mentionsMin && decCues && !incCues) {
          const res = matchMeanMedChoice('down', 'same', `Giảm giá trị nhỏ nhất (${loV}) ⇒ trung bình giảm, trung vị không đổi.`);
          if (res) return res;
        }
      }
    }

    // 2b. Median & Range Logic Puzzlers (`median-and-range-puzzlers`: Đúng / Sai / Không đủ thông tin — runs BEFORE ds check so 2-number puzzlers never bail!)
    if (slug === 'median-and-range-puzzlers' || (choices.length === 3 && choices.some((c) => /không đủ thông tin/i.test(c.text || c.content || '')))) {
      const normP = normalizeLatexText(stem);
      const medM = normP.match(/trung vị[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
      const rngM = normP.match(/(?:khoảng biến thiên|phạm vi|range)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
      const cntM = normP.match(/\$?(\d+)\$?\s*(?:số|giá trị|học sinh|người|ngày|cây|quả|bạn|điểm|mẫu|phần tử)/i);
      const maxM = normP.match(/(?:lớn nhất|cao nhất|nhiều nhất)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
      const minM = normP.match(/(?:nhỏ nhất|thấp nhất|ít nhất)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
      const medV = medM ? Number(medM[1]) : NaN;
      const rngV = rngM ? Number(rngM[1]) : NaN;
      const nV = cntM ? parseInt(cntM[1], 10) : NaN;
      const maxV = maxM ? Number(maxM[1]) : NaN;
      const minV = minM ? Number(minM[1]) : NaN;
      const stmtPart = (normP.split(/kết luận|khẳng định|phát biểu|đúng hay sai|nhận định/i).pop() || normP).toLowerCase();
      let verdict = null;
      if (Number.isFinite(medV) && Number.isFinite(rngV)) {
        const cM = stmtPart.match(/([+-]?\d+(?:\.\d+)?)/);
        const cVal = cM ? Number(cM[1]) : NaN;
        if (/hiệu giữa.*lớn nhất.*nhỏ nhất|lớn nhất trừ nhỏ nhất/i.test(stmtPart)) {
          verdict = Number.isFinite(cVal) ? (Math.abs(cVal - rngV) < 1e-4 ? 'true' : 'false') : 'true';
        } else if (Number.isFinite(maxV) && /nhỏ nhất/i.test(stmtPart) && Number.isFinite(cVal)) {
          verdict = Math.abs(cVal - (maxV - rngV)) < 1e-4 ? 'true' : 'false';
        } else if (Number.isFinite(minV) && /lớn nhất/i.test(stmtPart) && Number.isFinite(cVal)) {
          verdict = Math.abs(cVal - (minV + rngV)) < 1e-4 ? 'true' : 'false';
        } else if (/ít nhất một nửa|nửa số|50%/.test(stmtPart) && /lớn hơn hoặc bằng|nhỏ hơn hoặc bằng|từ .* trở lên|không vượt quá/.test(stmtPart)) {
          verdict = 'true';
        } else if (/phải có.*bằng|chắc chắn có.*bằng/.test(stmtPart) && Number.isFinite(nV) && Number.isFinite(cVal)) {
          verdict = (Math.abs(cVal - medV) < 1e-4 && nV % 2 === 1) ? 'true' : 'unknown';
        } else if (/lớn nhất/.test(stmtPart) && Number.isFinite(cVal)) {
          if (/nhỏ hơn/.test(stmtPart) && cVal <= medV) verdict = 'false';
          else if (/lớn hơn/.test(stmtPart) && cVal >= medV + rngV) verdict = 'false';
          else verdict = 'unknown';
        } else if (/nhỏ nhất/.test(stmtPart) && Number.isFinite(cVal)) {
          if (/lớn hơn/.test(stmtPart) && cVal >= medV) verdict = 'false';
          else if (/nhỏ hơn/.test(stmtPart) && cVal <= medV - rngV) verdict = 'false';
          else verdict = 'unknown';
        } else if (/trung bình|tổng|mốt/.test(stmtPart)) {
          verdict = 'unknown';
        }
      }
      if (verdict) {
        const hit = choices.findIndex((c) => {
          const t = (c.text || c.content || '').trim().toLowerCase();
          if (verdict === 'true') return /^đúng$/i.test(t);
          if (verdict === 'false') return /^sai$/i.test(t);
          return /không đủ thông tin/i.test(t);
        });
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Phân tích logic trung vị (${medV}) và khoảng biến thiên (${rngV}) → ${choices[hit].text}.`]);
      }
    }

    const ds = extractUngroupedDataset(info);
    if (!ds) return null;

    // 3. Histogram median interval (`mean-median-displays`)
    if (ds.histogram && choices.length >= 2) {
      const total = ds.histogram.reduce((s, b) => s + b.count, 0);
      const midPos = (total + 1) / 2;
      let cum = 0;
      let medBin = null;
      for (const b of ds.histogram) {
        cum += b.count;
        if (cum >= midPos) { medBin = b; break; }
      }
      if (medBin) {
        const hit = choices.findIndex((ch) => {
          const t = normalizeLatexText(ch.content || ch.text || '');
          return t.includes(String(medBin.lo)) && t.includes(String(medBin.hi));
        });
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Tổng tần số N=${total}, vị trí trung vị ${midPos} nằm trong nhóm [${medBin.lo}, ${medBin.hi}].`]);
      }
    }

    if (!ds.data || ds.data.length === 0) return null;
    const data = ds.data;

    // 4. Missing value given the mean (`find-a-missing-value-given-the-mean`)
    if (slug === 'find-a-missing-value-given-the-mean' || ds.hasMissing) {
      const meanM = normalizeLatexText(stem).match(/(?:trung bình(?: cộng)?|mean)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
      if (meanM) {
        const meanVal = Number(meanM[1]);
        let knownData = data;
        // If prose fallback accidentally included the mean value itself, remove one copy of meanVal!
        if (ds.source === 'prose' && !ds.totalCount && knownData.includes(meanVal)) {
          const copy = [...knownData];
          copy.splice(copy.lastIndexOf(meanVal), 1);
          knownData = copy;
        }
        const nTotal = ds.totalCount || (knownData.length + 1);
        const sumKnown = knownData.reduce((a, b) => a + b, 0);
        const missing = meanVal * nTotal - sumKnown;
        return makeNumericPlan(fmtCleanNum(missing), [`Giá trị còn thiếu = ${meanVal}·${nTotal} - ${fmtCleanNum(sumKnown)} = ${fmtCleanNum(missing)}`]);
      }
    }

    // 5. Variance (`variance`: 2 inputs = mean & variance; sample estimate `/ (n-1)` vs population `/ n`!)
    if (slug === 'variance' || /phương sai/i.test(low)) {
      const isSample = /ước lượng|mẫu ngẫu nhiên|chọn ngẫu nhiên|mẫu gồm|sample/i.test(low);
      const meanVal = calcMean(data);
      const varVal = calcVariance(data, isSample);
      const dec = detectRoundDecimals(stem) ?? 2;
      if ((info?.inputCount || 0) >= 2) {
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [roundToStr(meanVal, dec), roundToStr(varVal, dec)],
          steps: [`Trung bình = ${roundToStr(meanVal, dec)}, Phương sai (${isSample ? 'mẫu n-1' : 'tổng thể n'}) = ${roundToStr(varVal, dec)}`]
        };
      }
      return makeNumericPlan(roundToStr(varVal, dec), [`Phương sai = ${roundToStr(varVal, dec)}`]);
    }

    // 6. Standard deviation (`standard_deviation_of_a_population`)
    if (slug === 'standard_deviation_of_a_population' || /độ lệch chuẩn/i.test(low)) {
      const isSample = /ước lượng|mẫu ngẫu nhiên|chọn ngẫu nhiên|sample/i.test(low);
      const sd = Math.sqrt(calcVariance(data, isSample));
      const dec = detectRoundDecimals(stem) ?? 2;
      return makeNumericPlan(roundToStr(sd, dec), [`Độ lệch chuẩn σ ≈ ${roundToStr(sd, dec)}`]);
    }

    // 7. IQR (`calculating-the-interquartile-range--iqr-`) with optional Sorter
    if (slug === 'calculating-the-interquartile-range--iqr-' || /tứ phân vị|iqr/i.test(low)) {
      const iqr = calcIQR(data);
      const iqrStr = fmtCleanNum(iqr);
      if (info?.sorter?.cards?.length >= 3) {
        const sortedCards = info.sorter.cards
          .map((c, idx) => ({ c, v: parseMathNumber(c), idx }))
          .sort((a, b) => a.v - b.v)
          .map((x) => x.c);
        return {
          ok: true,
          action: 'multi_widget',
          sorter: { targetOrder: sortedCards },
          inputs: [iqrStr],
          steps: [`Sắp xếp không giảm và tính ΔQ = Q3 - Q1 = ${iqrStr}`]
        };
      }
      return makeNumericPlan(iqrStr, [`Khoảng tứ phân vị IQR = Q3 - Q1 = ${iqrStr}`]);
    }

    // 8. Median with optional Sorter OR Error-Analysis Radio (`calculating-the-median`, `calculating-the-median-from-data-displays`)
    if (slug === 'calculating-the-median' || slug === 'calculating-the-median-from-data-displays' || /trung vị|median/i.test(low)) {
      // 8a. Error-analysis radio (`calculating-the-median-from-data-displays` Template A)
      if (choices.length >= 2 && /sai|lỗi|nhầm|học sinh|bạn|tìm trung vị/i.test(low) && !/đúng|sai|không đủ thông tin/i.test(choices.map((c) => c.text).join(' '))) {
        const med = calcMedian(data);
        const rawMid = data.length % 2 === 1 ? data[(data.length - 1) / 2] : (data[data.length / 2 - 1] + data[data.length / 2]) / 2;
        const meanV = calcMean(data);
        const claimedM = normalizeLatexText(stem).match(/(?:trung vị là|bằng|kết quả là|tìm được)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const claimed = claimedM ? Number(claimedM[1]) : NaN;
        if (Number.isFinite(claimed)) {
          const isRight = Math.abs(claimed - med) < 1e-4;
          const forgotSort = !isRight && Math.abs(claimed - rawMid) < 1e-4;
          const usedMean = !isRight && Math.abs(claimed - meanV) < 0.05;
          const hit = choices.findIndex((ch) => {
            const t = (ch.text || ch.content || '').toLowerCase();
            if (isRight) return /không.*sai|làm đúng|chính xác/i.test(t);
            if (forgotSort) return /sắp xếp|thứ tự|tăng dần/i.test(t);
            if (usedMean) return /trung bình/i.test(t);
            return /giữa|trung vị|chia 2/i.test(t);
          });
          if (hit !== -1) {
            return makeRadioPlan(hit, choices, [`Trung vị chuẩn = ${fmtCleanNum(med)}, học sinh ra ${claimed} (${isRight ? 'đúng' : forgotSort ? 'chưa sắp xếp' : usedMean ? 'nhầm trung bình' : 'sai vị trí giữa'}).`]);
          }
        }
      }
      // 8b. Median & Range Logic Puzzlers (`median-and-range-puzzlers`: Đúng / Sai / Không đủ thông tin)
      if (slug === 'median-and-range-puzzlers' || (choices.length === 3 && choices.some((c) => /không đủ thông tin/i.test(c.text || c.content || '')))) {
        const medM = normalizeLatexText(stem).match(/trung vị[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const rngM = normalizeLatexText(stem).match(/(?:khoảng biến thiên|phạm vi|range)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const cntM = normalizeLatexText(stem).match(/\$?(\d+)\$?\s*(?:số|giá trị|học sinh|người|ngày|cây|quả|bạn|điểm|mẫu|phần tử)/i);
        const maxM = normalizeLatexText(stem).match(/(?:lớn nhất|cao nhất|nhiều nhất)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const minM = normalizeLatexText(stem).match(/(?:nhỏ nhất|thấp nhất|ít nhất)[^.\n]*?(?:là|bằng|=)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const medV = medM ? Number(medM[1]) : NaN;
        const rngV = rngM ? Number(rngM[1]) : NaN;
        const nV = cntM ? parseInt(cntM[1], 10) : NaN;
        const maxV = maxM ? Number(maxM[1]) : NaN;
        const minV = minM ? Number(minM[1]) : NaN;
        const stmtPart = (stem.split(/kết luận|khẳng định|phát biểu|đúng hay sai|nhận định/i).pop() || stem).toLowerCase();
        let verdict = null; // 'true' | 'false' | 'unknown'
        if (Number.isFinite(medV) && Number.isFinite(rngV)) {
          if (/hiệu giữa.*lớn nhất.*nhỏ nhất|lớn nhất trừ nhỏ nhất/i.test(stmtPart)) {
            const cM = stmtPart.match(/(\d+(?:\.\d+)?)/);
            verdict = cM ? (Math.abs(Number(cM[1]) - rngV) < 1e-4 ? 'true' : 'false') : 'true';
          } else if (Number.isFinite(maxV) && /nhỏ nhất/i.test(stmtPart)) {
            const expectedMin = maxV - rngV;
            const cM = stmtPart.match(/(\d+(?:\.\d+)?)/);
            if (cM) verdict = Math.abs(Number(cM[1]) - expectedMin) < 1e-4 ? 'true' : 'false';
          } else if (Number.isFinite(minV) && /lớn nhất/i.test(stmtPart)) {
            const expectedMax = minV + rngV;
            const cM = stmtPart.match(/(\d+(?:\.\d+)?)/);
            if (cM) verdict = Math.abs(Number(cM[1]) - expectedMax) < 1e-4 ? 'true' : 'false';
          } else if (/ít nhất một nửa|nửa số|50%/.test(stmtPart) && /lớn hơn hoặc bằng|nhỏ hơn hoặc bằng|từ .* trở lên|không vượt quá/.test(stmtPart)) {
            verdict = 'true';
          } else if (/phải có.*bằng|chắc chắn có.*bằng/.test(stmtPart) && Number.isFinite(nV)) {
            verdict = nV % 2 === 1 ? 'true' : 'unknown';
          } else if (/trung bình|tổng|mốt/.test(stmtPart)) {
            verdict = 'unknown';
          }
        }
        if (verdict) {
          const hit = choices.findIndex((c) => {
            const t = (c.text || c.content || '').trim().toLowerCase();
            if (verdict === 'true') return /^đúng$/i.test(t);
            if (verdict === 'false') return /^sai$/i.test(t);
            return /không đủ thông tin/i.test(t);
          });
          if (hit !== -1) return makeRadioPlan(hit, choices, [`Phân tích logic trung vị (${medV}) và khoảng biến thiên (${rngV}) → ${choices[hit].text}.`]);
        }
      }
      const med = calcMedian(data);
      const medStr = fmtCleanNum(med);
      if (info?.sorter?.cards?.length >= 3) {
        const sortedCards = info.sorter.cards
          .map((c, idx) => ({ c, v: parseMathNumber(c), idx }))
          .sort((a, b) => a.v - b.v)
          .map((x) => x.c);
        return {
          ok: true,
          action: 'multi_widget',
          sorter: { targetOrder: sortedCards },
          inputs: [medStr],
          steps: [`Sắp xếp tăng dần và tìm trung vị Me = ${medStr}`]
        };
      }
      if (info?.widgetType === 'numeric' || info?.inputCount >= 1) {
        return makeNumericPlan(medStr, [`Trung vị Me = ${medStr}`]);
      }
    }

    // 9. Mode (`mốt`) & Range (`khoảng biến thiên`)
    if (/mốt|\bmode\b/i.test(low)) {
      const modeVal = calcMode(data);
      return makeNumericPlan(fmtCleanNum(modeVal), [`Mốt của mẫu số liệu = ${fmtCleanNum(modeVal)}`]);
    }
    if (/khoảng biến thiên|\brange\b/i.test(low) && !choices.length) {
      const rng = Math.max(...data) - Math.min(...data);
      return makeNumericPlan(fmtCleanNum(rng), [`Khoảng biến thiên R = ${Math.max(...data)} - ${Math.min(...data)} = ${fmtCleanNum(rng)}`]);
    }

    // 10. Mean (`số trung bình`)
    if (/trung bình|\bmean\b/i.test(low)) {
      const meanVal = calcMean(data);
      const dec = detectRoundDecimals(stem);
      const ans = dec !== null ? roundToStr(meanVal, dec) : fmtCleanNum(meanVal);
      return makeNumericPlan(ans, [`Số trung bình cộng = ${ans}`]);
    }

    return null;
  }

  // =========================================================================
  // 8. CHAPTER 6: Hàm số, Đồ thị & Parabol & PT chứa căn (22 exercises)
  // =========================================================================
  function parseAlgebraicFunctionFormula(stem) {
    const norm = normalizeLatexText(stem);
    // Match `h(x) = ...` or `y = ...` or `k = 6x + 100`, SKIPPING bare numeric assignments like `x = -5`!
    const allEqs = Array.from(norm.matchAll(/\b([a-zA-Z])\s*(?:\(\s*([a-zA-Z])\s*\))?\s*=\s*([^$\n]+)/g));
    // Prefer explicit function notation `f(x) = ...` first, then any equation whose RHS contains a variable!
    const picked =
      allEqs.find((m) => Boolean(m[2]) && /[a-zA-Z]/.test(m[3])) ||
      allEqs.find((m) => /[a-zA-Z]/.test(m[3].replace(/[.,;]+$/, ''))) ||
      allEqs[0];
    if (!picked) return null;
    const fnName = picked[1];
    const rhs = picked[3].replace(/[.,;]+$/, '').trim();
    const rhsNoCmds = rhs.replace(/\\[a-zA-Z]+/g, ' ');
    const varName = picked[2] || (rhsNoCmds.match(/\b([xtwnmrspuvyz])\b/) || rhsNoCmds.match(/(?<![a-zA-Z])([a-zA-Z])(?![a-zA-Z])/) || ['', 'x'])[1];
    return { fnName, varName, rhs };
  }

  function parseQuadraticCoeffs(exprStr, varName = 'x') {
    // Evaluate at x = 0, 1, -1, 2 to recover exact a*x^2 + b*x + c for ANY quadratic form (standard, vertex, factored)!
    const y0 = evalNumericExpr(exprStr, { [varName]: 0 });
    const y1 = evalNumericExpr(exprStr, { [varName]: 1 });
    const ym1 = evalNumericExpr(exprStr, { [varName]: -1 });
    const y2 = evalNumericExpr(exprStr, { [varName]: 2 });
    if (![y0, y1, ym1, y2].every(Number.isFinite)) return null;
    const c = y0;
    const a = (y1 + ym1) / 2 - c;
    const b = (y1 - ym1) / 2;
    // Verify quadratic exactness at x = 2
    if (Math.abs(a * 4 + b * 2 + c - y2) > 1e-5 || Math.abs(a) < 1e-9) return null;
    const h = -b / (2 * a);
    const k = a * h * h + b * h + c;
    const disc = b * b - 4 * a * c;
    const roots = disc > 1e-9
      ? [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)].sort((u, v) => u - v)
      : Math.abs(disc) <= 1e-9 ? [h] : [];
    return { a, b, c, h, k, disc, roots };
  }

  function pickNiceSecondParabolaPoint(a, h, k, range = [[-10, 10], [-10, 10]]) {
    const [rx, ry] = range;
    // Search integer steps dx = ±1, ±2, ... for integer y inside range
    for (let dx = 1; dx <= 10; dx++) {
      for (const sgn of [1, -1]) {
        const x2 = h + sgn * dx;
        const y2 = a * dx * dx + k;
        if (x2 >= rx[0] && x2 <= rx[1] && y2 >= ry[0] && y2 <= ry[1] &&
            Math.abs(x2 - Math.round(x2)) < 1e-6 && Math.abs(y2 - Math.round(y2)) < 1e-6) {
          return [Math.round(x2), Math.round(y2)];
        }
      }
    }
    // Fallback: half-integer steps
    for (let dx = 1; dx <= 10; dx++) {
      const x2 = h + dx;
      const y2 = a * dx * dx + k;
      if (x2 >= rx[0] && x2 <= rx[1] && y2 >= ry[0] && y2 <= ry[1]) {
        return [Math.round(x2 * 2) / 2, Math.round(y2 * 2) / 2];
      }
    }
    return [h + 1, a + k];
  }

  function parsePiecewiseFromAlt(alt) {
    // Parse segments or discrete points from Graphie alt text
    const pts = extractSpokenPointsFromAlt(alt);
    if (pts.length === 0) return null;
    const isDiscrete = /plotted points|points? (?:are )?plotted|points? at/i.test(alt) && !/line segment|connect|from .* to/i.test(alt);
    return {
      isDiscrete,
      pts,
      evalAt(x) {
        for (const [px, py] of pts) {
          if (Math.abs(px - x) < 1e-5) return py;
        }
        if (isDiscrete) return NaN;
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
          const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
          if (x >= lo - 1e-5 && x <= hi + 1e-5 && Math.abs(x2 - x1) > 1e-6) {
            return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
          }
        }
        return NaN;
      }
    };
  }

  function solveFunctionsCh6(info, slug) {
    const stem = getStemText(info);
    const low = stem.toLowerCase();
    const choices = info?.choices || [];
    const vg = info?.vectorGraphs?.[0] || info?.graphieData;
    const alt = getAllAlts(info).join(' ');

    // 1. Vertical-line function test (`recog-func-2`)
    if (slug === 'recog-func-2' || /biểu diễn một hàm số hay không/i.test(low)) {
      let isFunc = null;
      if (vg?.closedCircles?.length >= 2) {
        // Check if any 2 closed dots share same x with different y
        let dupX = false;
        for (let i = 0; i < vg.closedCircles.length; i++) {
          for (let j = i + 1; j < vg.closedCircles.length; j++) {
            if (Math.abs(vg.closedCircles[i].x - vg.closedCircles[j].x) < 0.15 &&
                Math.abs(vg.closedCircles[i].y - vg.closedCircles[j].y) > 0.2) dupX = true;
          }
        }
        isFunc = !dupX;
      } else if (vg?.branches?.length >= 1) {
        // Sample x values; if >1 distinct y at any x, not a function!
        const [rx] = vg.plotRange || [[-6, 6]];
        let fail = false;
        for (let i = 1; i < 20; i++) {
          const xp = rx[0] + (i / 20) * (rx[1] - rx[0]);
          const ys = [];
          for (const br of vg.branches) {
            for (let k = 0; k < br.length - 1; k++) {
              const [x1, y1] = br[k], [x2, y2] = br[k + 1];
              if ((xp >= Math.min(x1, x2) - 1e-5) && (xp <= Math.max(x1, x2) + 1e-5) && Math.abs(x2 - x1) > 1e-5) {
                const y = y1 + ((xp - x1) / (x2 - x1)) * (y2 - y1);
                if (!ys.some((oy) => Math.abs(oy - y) < 0.25)) ys.push(y);
              }
            }
          }
          if (ys.length >= 2) { fail = true; break; }
        }
        isFunc = !fail;
      } else if (alt) {
        const pts = extractSpokenPointsFromAlt(alt);
        if (/vertical line/i.test(alt)) isFunc = false;
        else if (pts.length >= 2) {
          const xs = pts.map((p) => p[0]);
          isFunc = new Set(xs).size === xs.length;
        }
      }
      if (typeof isFunc === 'boolean' && choices.length >= 2) {
        const hit = choices.findIndex((c) => (isFunc ? /^có$/i : /^không$/i).test((c.text || c.content || '').trim()));
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Kiểm tra đường thẳng đứng (Vertical Line Test) → ${isFunc ? 'Có' : 'Không'}.`]);
      }
    }

    // Shared balanced-brace extractor for all `\sqrt{...}` radicands and `\frac{...}{...}` denominators (handles nesting like `\frac{1}{\sqrt{x-3}}`!)
    const extractDomainConstraints = (exprStr) => {
      const s = normalizeLatexText(exprStr);
      const rads = [], dens = [];
      const readBalanced = (start) => {
        if (s[start] !== '{') return null;
        let d = 1, j = start + 1;
        while (j < s.length && d > 0) {
          if (s[j] === '{') d++;
          else if (s[j] === '}') d--;
          j++;
        }
        return d === 0 ? { inner: s.slice(start + 1, j - 1), end: j } : null;
      };
      for (let i = 0; i < s.length; i++) {
        if (s.startsWith('\\sqrt', i)) {
          let p = i + 5;
          while (s[p] === ' ') p++;
          if (s[p] === '[') { const cb = s.indexOf(']', p); if (cb !== -1) p = cb + 1; }
          while (s[p] === ' ') p++;
          const g = readBalanced(p);
          if (g) rads.push(g.inner);
        } else if (s.startsWith('\\frac', i)) {
          let p = i + 5;
          while (s[p] === ' ') p++;
          const num = readBalanced(p);
          if (num) {
            let q = num.end;
            while (s[q] === ' ') q++;
            const den = readBalanced(q);
            if (den) dens.push(den.inner);
          }
        }
      }
      return { rads, dens };
    };

    const makeDomainChecker = (fn) => {
      const rhs = normalizeLatexText(fn.rhs);
      const { rads, dens } = extractDomainConstraints(rhs);
      const isDef = (xVal) => {
        for (const rStr of rads) {
          const r = evalNumericExpr(rStr, { [fn.varName]: xVal });
          if (!Number.isFinite(r) || r < -1e-9) return false;
        }
        for (const dStr of dens) {
          const d = evalNumericExpr(dStr, { [fn.varName]: xVal });
          if (!Number.isFinite(d) || Math.abs(d) < 1e-9) return false;
        }
        return Number.isFinite(evalNumericExpr(rhs, { [fn.varName]: xVal }));
      };
      const critPts = [];
      for (const sub of [...rads, ...dens]) {
        const cleanSub = sub.replace(/\\sqrt\{([^}]+)\}/g, '$1');
        const q = parseQuadraticCoeffs(cleanSub, fn.varName);
        if (q) {
          for (const rt of q.roots) critPts.push(rt);
          continue;
        }
        const f0 = evalNumericExpr(cleanSub, { [fn.varName]: 0 });
        const f1 = evalNumericExpr(cleanSub, { [fn.varName]: 1 });
        if (Number.isFinite(f0) && Number.isFinite(f1) && Math.abs(f1 - f0) > 1e-9) {
          critPts.push(-f0 / (f1 - f0));
        }
      }
      return { isDef, critPts };
    };

    // 2. Categorizer: `values-in-domain`
    if (slug === 'values-in-domain' || info?.categorizer) {
      const fn = parseAlgebraicFunctionFormula(stem);
      if (fn && info?.categorizer?.items?.length >= 1) {
        const cats = info.categorizer.categories || ['Thuộc tập xác định', 'Không thuộc tập xác định'];
        const inIdx = cats.findIndex((c) => !/không/i.test(c));
        const outIdx = cats.findIndex((c) => /không/i.test(c));
        const { isDef } = makeDomainChecker(fn);
        const values = info.categorizer.items.map((it) => {
          const xv = parseMathNumber(it);
          return isDef(xv) ? (inIdx >= 0 ? inIdx : 0) : (outIdx >= 0 ? outIdx : 1);
        });
        return {
          ok: true,
          action: 'categorizer',
          values,
          steps: [`Kiểm tra từng giá trị x với ${fn.fnName}(${fn.varName}) = ${fn.rhs} → [${values.join(', ')}]`]
        };
      }
    }

    // 3. Domain of algebraic functions (`domain-of-algebraic-functions`)
    if (slug === 'domain-of-algebraic-functions' || (/tìm tập xác định của hàm số/i.test(low) && choices.length >= 2 && !vg && !alt)) {
      const fn = parseAlgebraicFunctionFormula(stem);
      if (fn) {
        const { isDef, critPts } = makeDomainChecker(fn);
        const testPts = [-100, -10, -5, -2, -1, -0.5, 0, 0.5, 1, 2, 3, 4, 5, 10, 100];
        // Also probe every boundary/excluded number mentioned in ANY choice so `x != 4` can NEVER masquerade as ℝ!
        const choiceCritPts = [];
        for (const ch of choices) {
          const ct = normalizeLatexText(ch.content || ch.latex || ch.text || '');
          for (const nm of ct.matchAll(/([+-]?\d+(?:\.\d+)?)/g)) {
            const v = Number(nm[1]);
            if (Number.isFinite(v) && Math.abs(v) <= 1000) choiceCritPts.push(v, v - 0.05, v + 0.05);
          }
        }
        const probes = Array.from(new Set([...testPts, ...critPts, ...critPts.map((c) => c - 0.01), ...critPts.map((c) => c + 0.01), ...choiceCritPts]));
        const scoreChoice = (ch) => {
          const ct = normalizeLatexText(ch.content || ch.latex || ch.text || '');
          const isAllReal = (/mọi số thực|mọi giá trị|tất cả các số thực|all real/i.test(ct) || /^[\s$]*(?:\\R|\\mathbb\{R\}|R)[\s$]*$/.test(ct)) &&
            !/thỏa mãn|khác|!=|trừ|\\setminus|nhỏ hơn|lớn hơn|[<>]/i.test(ct);
          // Extract ALL exclusions: `x != 2`, `khác -3 và 3`, `\mathbb{R} \setminus \{-2; 2\}`
          const exclVals = [];
          const setMinusM = ct.match(/(?:\\setminus|\\)\s*\\?\{([^}]+)\}/);
          if (setMinusM) {
            const fs = parseExplicitFiniteSet(`{${setMinusM[1]}}`);
            if (fs) for (const v of fs) if (typeof v === 'number') exclVals.push(v);
          }
          for (const nm of ct.matchAll(/(?:!=|khác)\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))/gi)) {
            const v = parseMathNumber(nm[1]);
            if (Number.isFinite(v)) exclVals.push(v);
          }
          const iv = parseRealInterval(ct);
          let match = 0;
          for (const p of probes) {
            let cDef = null;
            if (isAllReal) {
              cDef = true;
            } else if (iv || exclVals.length > 0) {
              const okIv = iv ? inInterval(p, iv) : true;
              const okEx = exclVals.every((ev) => Math.abs(p - ev) > 1e-5);
              cDef = okIv && okEx;
            }
            if (cDef === null) return -1;
            if (cDef === isDef(p)) match++;
          }
          return match / probes.length;
        };
        const scored = choices.map((c, i) => ({ i, s: scoreChoice(c) })).sort((a, b) => b.s - a.s);
        if (scored[0] && scored[0].s >= 0.99) {
          return makeRadioPlan(scored[0].i, choices, [`Xác định điều kiện xác định của ${fn.rhs} → đáp án ${String.fromCharCode(65 + scored[0].i)}.`]);
        }
      }
    }

    // 3b. `interpreting-domain`: Dual radioGroups (Group 0: Số nguyên vs Số thực; Group 1: Domain interval from word problem)
    if (slug === 'interpreting-domain' || (info?.radioGroups?.length >= 2 && /số nguyên|số thực/i.test((info.radioGroups[0] || []).map((c) => c.text || c.content).join(' ')))) {
      const g0 = info.radioGroups?.[0] || [];
      const g1 = info.radioGroups?.[1] || [];
      if (g0.length >= 2 && g1.length >= 2) {
        // Identify the input variable's unit phrase (e.g. `của $w$ kg hạt thì là` or `trong đó ...`)
        const fnDefM = stem.match(/\$?[a-zA-Z]\s*\(\s*([a-zA-Z])\s*\)\$?/);
        const inVar = fnDefM ? fnDefM[1] : '';
        const varUnitM = inVar
          ? stem.match(new RegExp(`(?:của|với|sau|khi|trong đó|biến)[^.\\n]{0,25}\\$?${inVar}\\$?\\s*([^.\\n]{1,40})`, 'i'))
          : null;
        const inputSentence = (varUnitM ? varUnitM[0] : ((stem.match(/(?:trong đó|với|biến)\s+[^.\n]+/i) || [stem])[0])).toLowerCase();
        const isContinuous = /thời gian|giây|phút|giờ|mét|cm|mm|km|lít|ml|kg|gam|nhiệt độ|độ cao|khoảng cách|diện tích|thể tích|tốc độ|vận tốc|khối lượng|trọng lượng|độ dài|chiều cao|chiều rộng|chiều dài|quãng đường|tỷ lệ|phần trăm/i.test(inputSentence);
        const isInteger = !isContinuous && /số lượng|vé|người|học sinh|khách|quyển|cuốn|chiếc|cái|cây|quả|bóng|hộp|gói|túi|lần|ngày|tuần|tháng|năm|bài|câu|bánh|kẹo|ly|cốc|đôi|bộ|nhóm|đội|tầng|ghế|xe|món|con|tờ|viên|bông/i.test(inputSentence);
        const idx0 = g0.findIndex((c) => (isInteger ? /số nguyên/i : /số thực/i).test(c.text || c.content || ''));
        // Determine domain bounds [lo, hi] from stem numbers (allowing optional units like `từ $1$ kg đến $1000$ kg`!)
        const rangeM = normalizeLatexText(stem).match(/từ\s*\$?([+-]?\d+(?:\.\d+)?)\$?(?:\s+[a-zà-ỹ]{1,12}){0,2}\s*(?:đến|tới)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        const maxM = normalizeLatexText(stem).match(/(?:tối đa|nhiều nhất|không quá|lên đến|tổng cộng|sức chứa|có sẵn)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
        let lo = 0, hi = Infinity;
        if (rangeM) { lo = Number(rangeM[1]); hi = Number(rangeM[2]); }
        else if (maxM) { lo = 0; hi = Number(maxM[1]); }
        else {
          const fn = parseAlgebraicFunctionFormula(stem);
          if (fn) {
            const f0 = evalNumericExpr(fn.rhs, { [fn.varName]: 0 });
            const f1 = evalNumericExpr(fn.rhs, { [fn.varName]: 1 });
            if (Number.isFinite(f0) && Number.isFinite(f1) && (f1 - f0) < -1e-9 && f0 > 0) {
              hi = -f0 / (f1 - f0);
            }
          }
        }
        const idx1 = g1.findIndex((c) => {
          const rawC = normalizeLatexText(c.content || c.latex || c.text || '');
          let iv = parseRealInterval(rawC);
          if (!iv) {
            const tm = rawC.match(/từ\s*\$?([+-]?\d+(?:\.\d+)?)\$?\s*(?:đến|tới)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/i);
            if (tm) iv = { lo: Number(tm[1]), hi: Number(tm[2]), loInc: true, hiInc: true };
            else if (/không âm|lớn hơn hoặc bằng\s*0|dương/i.test(rawC)) iv = { lo: 0, hi: Infinity, loInc: true, hiInc: false };
          }
          if (!iv) return false;
          const loOk = Math.abs(iv.lo - lo) < 0.2;
          const hiOk = !Number.isFinite(hi) ? !Number.isFinite(iv.hi) : Math.abs(iv.hi - hi) < 0.5;
          return loOk && hiOk;
        });
        if (idx0 !== -1 && idx1 !== -1) {
          return {
            ok: true,
            action: 'multi_widget',
            radioGroups: [idx0, idx1],
            steps: [`Miền xác định thực tế: loại số = ${g0[idx0].text || g0[idx0].content}, miền = [${lo}, ${Number.isFinite(hi) ? fmtCleanNum(hi) : '+∞'}].`]
          };
        }
      }
    }

    // 4. Domain & Range from graph (`domain_and_range_0.5`)
    if (slug === 'domain_and_range_0.5' || (/tìm tập (?:xác định|giá trị) của hàm/i.test(low) && (vg || alt))) {
      const wantRange = /tập giá trị|range/i.test(low);
      let pts = [];
      if (vg?.branches?.length) pts = vg.branches.flat();
      else if (vg?.closedCircles?.length >= 2) pts = vg.closedCircles.map((c) => [c.x, c.y]);
      else if (alt) pts = extractSpokenPointsFromAlt(alt);
      if (pts.length >= 2 && choices.length >= 2) {
        const hasIntervalChoices = choices.some((ch) => parseRealInterval(ch.content || ch.latex || ch.text || ''));
        if (hasIntervalChoices || /continuous|đường cong|đoạn thẳng|nối/i.test(alt)) {
          const coords = pts.map((p) => (wantRange ? p[1] : p[0]));
          const lo = Math.min(...coords), hi = Math.max(...coords);
          const openPts = vg?.openCircles || [];
          const loOpen = /open endpoint|vòng tròn rỗng/i.test(alt) && openPts.some((o) => Math.abs((wantRange ? o.y : o.x) - lo) < 0.15);
          const hiOpen = /open endpoint|vòng tròn rỗng/i.test(alt) && openPts.some((o) => Math.abs((wantRange ? o.y : o.x) - hi) < 0.15);
          const wantLoInc = !loOpen && (!vg?.openCircles?.length || Boolean(vg?.closedCircles?.some((c) => Math.abs((wantRange ? c.y : c.x) - lo) < 0.15)) || /closed/i.test(alt) || openPts.every((o) => Math.abs((wantRange ? o.y : o.x) - lo) >= 0.15));
          const wantHiInc = !hiOpen && (!vg?.openCircles?.length || Boolean(vg?.closedCircles?.some((c) => Math.abs((wantRange ? c.y : c.x) - hi) < 0.15)) || /closed/i.test(alt) || openPts.every((o) => Math.abs((wantRange ? o.y : o.x) - hi) >= 0.15));
          const hitIv = choices.findIndex((ch) => {
            const civ = parseRealInterval(ch.content || ch.latex || ch.text || '');
            return civ && Math.abs(civ.lo - lo) < 0.2 && Math.abs(civ.hi - hi) < 0.2 && civ.loInc === wantLoInc && civ.hiInc === wantHiInc;
          });
          if (hitIv !== -1) return makeRadioPlan(hitIv, choices, [`${wantRange ? 'Tập giá trị' : 'Tập xác định'}: ${wantLoInc ? '[' : '('}${lo}; ${hi}${wantHiInc ? ']' : ')'}.`]);
        }
        const vals = Array.from(new Set(pts.map((p) => (wantRange ? p[1] : p[0])))).sort((a, b) => a - b);
        const hit = choices.findIndex((ch) => {
          const fs = parseExplicitFiniteSet(ch.content || ch.latex || ch.text || '');
          return fs && fs.length === vals.length && fs.every((v, i) => Math.abs(v - vals[i]) < 0.15);
        });
        if (hit !== -1) return makeRadioPlan(hit, choices, [`${wantRange ? 'Tập giá trị' : 'Tập xác định'} = {${vals.join(', ')}}.`]);
      }
    }

    // 5. Parabola Grapher (`graphing_parabolas_0.5`, `graphing_parabolas_2`, `parabolas-intro`)
    if (slug === 'graphing_parabolas_0.5' || slug === 'graphing_parabolas_2' || slug === 'parabolas-intro' ||
        (info?.grapher?.availableTypes?.includes('quadratic'))) {
      const range = info?.grapher?.range || [[-10, 10], [-10, 10]];
      // Case 5a: Verbal parabola ("có đỉnh là điểm (h; k) và giao với trục tung tại y = y0 / đi qua (x1; y1)")
      const vtxM = normalizeLatexText(stem).match(/đỉnh[^(\n]*\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/i);
      if (vtxM && info?.widgetType === 'grapher') {
        const h = Number(vtxM[1]), k = Number(vtxM[2]);
        let p2 = null;
        const yIntM = normalizeLatexText(stem).match(/trục tung[^0-9-\n]*y\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
        const xIntM = normalizeLatexText(stem).match(/trục hoành[^0-9-\n]*x\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
        const allPts = Array.from(normalizeLatexText(stem).matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g))
          .map((m) => [Number(m[1]), Number(m[2])]);
        if (yIntM) p2 = [0, Number(yIntM[1])];
        else if (xIntM) p2 = [Number(xIntM[1]), 0];
        else if (allPts.length >= 2) p2 = allPts[1];
        if (p2) {
          return {
            ok: true,
            action: 'grapher',
            plotType: 'quadratic',
            coords: [[h, k], p2],
            asymptote: [],
            range,
            steps: [`Vẽ parabol đỉnh (${h}; ${k}) đi qua (${p2[0]}; ${p2[1]}).`]
          };
        }
      }
      // Case 5b: Algebraic quadratic equation
      const fn = parseAlgebraicFunctionFormula(stem);
      if (fn && (info?.widgetType === 'grapher' || info?.grapher?.availableTypes?.includes('quadratic'))) {
        const q = parseQuadraticCoeffs(fn.rhs, fn.varName);
        if (q) {
          const p2 = pickNiceSecondParabolaPoint(q.a, q.h, q.k, range);
          return {
            ok: true,
            action: 'grapher',
            plotType: 'quadratic',
            coords: [[q.h, q.k], p2],
            asymptote: [],
            range,
            steps: [`Parabol y = ${fn.rhs}: đỉnh I(${fmtCleanNum(q.h)}; ${fmtCleanNum(q.k)}), điểm thứ 2 (${p2[0]}; ${p2[1]}).`]
          };
        }
      }
      // Case 5c: `parabolas-intro` Template B (3 Graphie radio choices)
      if (choices.length >= 2 && choices.some((c) => c.imgAlt || c.vectorGraph)) {
        const wantOneXInt = /duy nhất một giao điểm với trục hoành|một nghiệm/i.test(low);
        const wantNoXInt = /không cắt trục hoành|không có giao điểm/i.test(low);
        const wantTwoXInt = /hai giao điểm với trục hoành/i.test(low);
        if (wantOneXInt || wantNoXInt || wantTwoXInt) {
          const hit = choices.findIndex((ch) => {
            const cAlt = (ch.imgAlt || '').toLowerCase();
            if (wantOneXInt) return /touches the x-axis|x-intercept at|vertex at \([^)]*,\s*0\)|vertex.*zero\./i.test(cAlt) && !/x-intercepts at/i.test(cAlt);
            if (wantNoXInt) return /does not intersect|no x-intercept/i.test(cAlt);
            if (wantTwoXInt) return /x-intercepts at/i.test(cAlt);
            return false;
          });
          if (hit !== -1) return makeRadioPlan(hit, choices, [`Kiểm tra số giao điểm trục hoành của parabol → đáp án ${String.fromCharCode(65 + hit)}.`]);
        }
      }
    }

    // 6. `interpreting-parabolas`: Mafs interactive-graph `point` on Graphie parabola SVG (OR direct algebraic formula!)
    if (slug === 'interpreting-parabolas' || (info?.grapher?.availableTypes?.includes('point') && (vg?.branches?.length || parseAlgebraicFunctionFormula(stem)))) {
      const range = info?.grapher?.range || vg?.plotRange || [[-10, 10], [-10, 10]];
      const step = info?.grapher?.step || [1, 1];
      const snap = (v, s) => Math.round(v / (s / 2)) * (s / 2);
      // Prioritize the bold question prompt (`**...**`) so setup phrases like "so với mặt đất" never override "độ cao cực đại"!
      const boldPrompt = (stem.match(/\*\*([^*]+)\*\*/g) || []).join(' ').toLowerCase();
      const targetText = boldPrompt || low;
      const isMaxQ = /cao nhất|lớn nhất|đỉnh|tối đa|cực đại|maximum|highest/i.test(targetText);
      const isMinQ = !isMaxQ && /thấp nhất|nhỏ nhất|tối thiểu|cực tiểu|minimum|lowest/i.test(targetText);
      const isGroundQ = !isMaxQ && !isMinQ && /chạm đất|rơi xuống|mặt đất|bằng 0|hits the ground|land/i.test(targetText);
      const isInitQ = !isMaxQ && !isMinQ && !isGroundQ && /ban đầu|bắt đầu|tại thời điểm 0|launch|initial/i.test(targetText);
      let target = null;
      const fnP = parseAlgebraicFunctionFormula(stem);
      const qP = fnP ? parseQuadraticCoeffs(fnP.rhs, fnP.varName) : null;
      if (qP) {
        if (isMaxQ || isMinQ) {
          target = [snap(qP.h, step[0]), snap(qP.k, step[1])];
        } else if (isGroundQ) {
          const r = qP.roots.find((x) => x > 0) ?? qP.roots[0];
          if (Number.isFinite(r)) target = [snap(r, step[0]), 0];
        } else if (isInitQ) {
          target = [0, snap(qP.c, step[1])];
        }
      }
      const pts = (vg?.branches || []).flat();
      if (!target && pts.length >= 5) {
        if (isMaxQ || (!isMinQ && !isGroundQ && !isInitQ && /cao nhất|lớn nhất|đỉnh|tối đa|cực đại|maximum|highest/i.test(low))) {
          let best = pts[0];
          for (const p of pts) if (p[1] > best[1]) best = p;
          target = [snap(best[0], step[0]), snap(best[1], step[1])];
        } else if (isMinQ || (!isGroundQ && !isInitQ && /thấp nhất|nhỏ nhất|tối thiểu|cực tiểu|minimum|lowest/i.test(low))) {
          let best = pts[0];
          for (const p of pts) if (p[1] < best[1]) best = p;
          target = [snap(best[0], step[0]), snap(best[1], step[1])];
        } else if (isGroundQ || (!isInitQ && /chạm đất|rơi xuống|mặt đất|bằng 0|hits the ground|land/i.test(low))) {
          let best = null, bestAbsY = Infinity;
          for (const p of pts) {
            if (p[0] > 0.2 && Math.abs(p[1]) < bestAbsY) { bestAbsY = Math.abs(p[1]); best = p; }
          }
          if (best) target = [snap(best[0], step[0]), 0];
        } else if (isInitQ || /ban đầu|bắt đầu|tại thời điểm 0|launch|initial/i.test(low)) {
          let best = null, bestAbsX = Infinity;
          for (const p of pts) {
            if (Math.abs(p[0]) < bestAbsX) { bestAbsX = Math.abs(p[0]); best = p; }
          }
          if (best) target = [0, snap(best[1], step[1])];
        }
      }
      if (target) {
        return {
          ok: true,
          action: 'grapher',
          plotType: 'point',
          coords: [target],
          asymptote: [],
          range,
          steps: [`Đặt điểm trên đồ thị parabol tại (${target[0]}; ${target[1]}).`]
        };
      }
    }

    // 7. `rewriting-expressions-to-reveal-information` (4 inputs: smaller root, larger root, vertex x, vertex y)
    if (slug === 'rewriting-expressions-to-reveal-information' || ((info?.inputCount || 0) === 4 && /đỉnh|nghiệm|bằng 0/i.test(low))) {
      const fn = parseAlgebraicFunctionFormula(stem);
      if (fn) {
        const q = parseQuadraticCoeffs(fn.rhs, fn.varName);
        if (q && q.roots.length === 2) {
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [fmtCleanNum(q.roots[0]), fmtCleanNum(q.roots[1]), fmtCleanNum(q.h), fmtCleanNum(q.k)],
            steps: [`Nghiệm: ${fmtCleanNum(q.roots[0])}, ${fmtCleanNum(q.roots[1])}; Đỉnh: (${fmtCleanNum(q.h)}; ${fmtCleanNum(q.k)})`]
          };
        }
      }
    }

    // 8. `identifying-and-using-quadratic-forms` (radio + 1-2 numeric inputs; handles 3 quadratic forms appearing ONLY in choices!)
    if (slug === 'identifying-and-using-quadratic-forms' || (choices.length >= 2 && (info?.inputCount || 0) >= 1 && /dạng|đỉnh|trục tung|trục hoành|nghiệm/i.test(low))) {
      let fn = parseAlgebraicFunctionFormula(stem);
      let q = fn ? parseQuadraticCoeffs(fn.rhs, fn.varName) : null;
      if (!q) {
        // Recover quadratic from the first valid quadratic formula in choices (e.g. `m(x) = -2x^2 + 24x - 54`)!
        for (const ch of choices) {
          const cFn = parseAlgebraicFunctionFormula(ch.content || ch.latex || '');
          const cq = cFn ? parseQuadraticCoeffs(cFn.rhs, cFn.varName) : null;
          if (cq) { fn = cFn; q = cq; break; }
        }
      }
      if (fn && q) {
        const wantVertex = /đỉnh|cực trị|cực đại|cực tiểu|lớn nhất|nhỏ nhất|vertex/i.test(low);
        const wantRoots = /trục hoành|nghiệm|bằng 0|zero/i.test(low);
        const wantYInt = /trục tung|y-intercept/i.test(low);
        const hit = choices.findIndex((ch) => {
          const cFn = parseAlgebraicFunctionFormula(ch.content || ch.latex || '');
          const cExpr = cFn ? cFn.rhs : (ch.content || ch.latex || '');
          const cq = parseQuadraticCoeffs(cExpr, fn.varName);
          if (!cq || Math.abs(cq.a - q.a) > 1e-4 || Math.abs(cq.b - q.b) > 1e-4 || Math.abs(cq.c - q.c) > 1e-4) return false;
          const raw = normalizeLatexText(cExpr);
          if (wantVertex) return /\([^)]+\)\s*\^\s*\{?2\}?/.test(raw);
          if (wantRoots) return /\([^)]+\)\s*\*?\s*\([^)]+\)/.test(raw);
          if (wantYInt) return !/\(/.test(raw);
          return true;
        });
        const wantVertexX = /hoành độ|trục đối xứng|khi\s*\$?[xt]\$?\s*=|giá trị.*của\s*\$?[xt]\$?|sau bao lâu|bao nhiêu giây/i.test(low) && !/tung độ|giá trị lớn nhất|giá trị nhỏ nhất/i.test(low);
        const inputs = wantVertex
          ? ((info?.inputCount || 1) >= 2 ? [fmtCleanNum(q.h), fmtCleanNum(q.k)] : [fmtCleanNum(wantVertexX ? q.h : q.k)])
          : wantYInt
            ? [fmtCleanNum(q.c)]
            : (info?.inputCount || 1) >= 2 && q.roots.length >= 2
              ? [fmtCleanNum(q.roots[0]), fmtCleanNum(q.roots[1])]
              : q.roots.length >= 1
                ? [fmtCleanNum(/lớn hơn|lớn nhất/i.test(low) ? q.roots[q.roots.length - 1] : q.roots[0])]
                : [];
        if (hit !== -1 && inputs.length > 0) {
          return {
            ok: true,
            action: 'multi_widget',
            choiceIndex: hit,
            inputs,
            steps: [`Chọn dạng tương đương phù hợp (${String.fromCharCode(65 + hit)}) và điền giá trị [${inputs.join(', ')}].`]
          };
        }
      }
    }

    const isQuizOrTest = !slug || !TOAN_10_SLUGS.has(slug);

    // 9. `key-features-quadratics`: standard-form quadratic word problem (also on Quizzes/Unit Tests!)
    if (slug === 'key-features-quadratics' || (isQuizOrTest && /cao nhất|lớn nhất|tối đa|nhỏ nhất|tối thiểu|chạm đất|mặt đất|đáp xuống|ban đầu|bắt đầu/i.test(low))) {
      const fn = parseAlgebraicFunctionFormula(stem);
      if (fn) {
        const q = parseQuadraticCoeffs(fn.rhs, fn.varName);
        if (q) {
          let val = NaN;
          if (/cao nhất|lớn nhất|tối đa|nhỏ nhất|tối thiểu/.test(low)) {
            val = /sau bao lâu|bao nhiêu giây|khi nào|chiều rộng|giá trị nào của/.test(low) ? q.h : q.k;
          } else if (/chạm đất|mặt đất|bằng 0|hết/.test(low)) {
            val = q.roots.find((r) => r > 0) ?? q.roots[0];
          } else if (/ban đầu|bắt đầu|lúc đầu/.test(low)) {
            val = q.c;
          }
          if (Number.isFinite(val)) {
            if (choices.length >= 2) {
              const hits = [];
              choices.forEach((ch, idx) => {
                const t = normalizeLatexText(ch.content || ch.latex || ch.text || '');
                const nums = Array.from(t.matchAll(/([+-]?\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
                if (nums.length === 1 && Math.abs(nums[0] - val) < 1e-4) hits.push(idx);
              });
              if (hits.length === 1) {
                return makeRadioPlan(hits[0], choices, [`Hàm bậc hai ${fn.rhs} → kết quả = ${fmtCleanNum(val)} → đáp án ${String.fromCharCode(65 + hits[0])}.`]);
              }
            } else {
              return makeNumericPlan(fmtCleanNum(val), [`Hàm bậc hai ${fn.rhs} → kết quả = ${fmtCleanNum(val)}`]);
            }
          }
        }
      }
    }

    // 10. `evaluate-functions` & `functions_matching_inputs_outputs`
    if (slug === 'evaluate-functions' || slug === 'functions_matching_inputs_outputs' || (isQuizOrTest && !choices.length && !vg && !alt)) {
      const fn = parseAlgebraicFunctionFormula(stem);
      if (fn) {
        const cleanFnStem = normalizeLatexText(stem).replace(/\$/g, '');
        const outM = cleanFnStem.match(/\[\[[^\]]+\]\]\s*(?:\\Big)?\)\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/);
        if (outM) {
          const yTarget = parseMathNumber(outM[1]);
          const f0 = evalNumericExpr(fn.rhs, { [fn.varName]: 0 });
          const f1 = evalNumericExpr(fn.rhs, { [fn.varName]: 1 });
          if (Number.isFinite(f0) && Number.isFinite(f1) && Math.abs(f1 - f0) > 1e-9) {
            const xAns = (yTarget - f0) / (f1 - f0);
            const checkY = evalNumericExpr(fn.rhs, { [fn.varName]: xAns });
            if (Number.isFinite(checkY) && Math.abs(checkY - yTarget) < 1e-4) {
              return makeNumericPlan(fmtCleanNum(xAns), [`Giải ${fn.rhs} = ${yTarget} ⇒ ${fn.varName} = ${fmtCleanNum(xAns)}`]);
            }
          }
          const qFn = parseQuadraticCoeffs(fn.rhs, fn.varName);
          if (qFn) {
            const disc = qFn.b * qFn.b - 4 * qFn.a * (qFn.c - yTarget);
            if (disc >= -1e-9) {
              const r = (-qFn.b + Math.sqrt(Math.max(0, disc))) / (2 * qFn.a);
              return makeNumericPlan(fmtCleanNum(r), [`Giải ${fn.rhs} = ${yTarget} ⇒ ${fn.varName} = ${fmtCleanNum(r)}`]);
            }
          }
        }
        // Direct evaluation: `r = 3`, `x = -5`, `f(-5) =`, or `Tính f(-5)`
        const inM = cleanFnStem.match(new RegExp(`(?<![a-zA-Z])${fn.varName}\\s*=\\s*([+-]?(?:\\d+(?:\\.\\d+)?|\\\\frac\\{[^}]+\\}\\{[^}]+\\}))`)) ||
          cleanFnStem.match(new RegExp(`(?<![a-zA-Z])${fn.fnName}\\s*\\(\\s*([+-]?(?:\\d+(?:\\.\\d+)?|\\\\frac\\{[^}]+\\}\\{[^}]+\\}))\\s*\\)`));
        if (inM) {
          const xVal = parseMathNumber(inM[1]);
          const yVal = evalNumericExpr(fn.rhs, { [fn.varName]: xVal });
          if (Number.isFinite(yVal)) {
            return makeNumericPlan(fmtCleanNum(yVal), [`Thay ${fn.varName} = ${xVal} vào ${fn.rhs} ⇒ ${fmtCleanNum(yVal)}`]);
          }
        }
      }
    }

    // 11. `evaluate-functions-from-their-graph` & `functions_2` (supports dual curves f & g via curvesByName!)
    if (slug === 'evaluate-functions-from-their-graph' || slug === 'functions_2' ||
        (isQuizOrTest && (vg || alt) && choices.length === 0 && /\b[fghkpqv]\s*\(\s*[+-]?\d/i.test(stem))) {
      const ge = root.KAVGraphieEngine;
      const evalGraph = (xVal, fnLetter) => {
        if (vg?.isVectorGraph && fnLetter && ge?.queryNamedCurveAtX && vg.curvesByName?.[fnLetter]) {
          const nv = ge.queryNamedCurveAtX(vg, fnLetter, xVal);
          if (Number.isFinite(nv)) return nv;
        }
        if (vg?.isVectorGraph && ge?.queryVectorGraphAtX && (!fnLetter || !vg.curvesByName || Object.keys(vg.curvesByName).length <= 1)) {
          const q = ge.queryVectorGraphAtX(vg, xVal);
          if (Number.isFinite(q?.fVal)) return q.fVal;
        }
        if (alt) {
          let seg = alt;
          if (fnLetter) {
            const fnRe = new RegExp(`(?:y\\s+equals\\s+${fnLetter}\\s+of\\s+x|function\\s+${fnLetter}\\b|\\b${fnLetter}\\s*\\()`, 'i');
            if (fnRe.test(alt)) {
              const paras = alt.split(/\n+/);
              const matchedP = paras.find((p) => fnRe.test(p));
              if (matchedP) seg = matchedP;
              else {
                const sents = alt.split(/\.\s+/);
                const matched = sents.filter((s) => fnRe.test(s));
                if (matched.length > 0) seg = matched.join('. ');
              }
            }
          }
          const pw = parsePiecewiseFromAlt(seg);
          if (pw) {
            const val = pw.evalAt(xVal);
            if (Number.isFinite(val)) return val;
          }
          const pts = extractSpokenPointsFromAlt(seg);
          const hitPt = pts.find((p) => Math.abs(p[0] - xVal) < 0.15);
          if (hitPt) return hitPt[1];
        }
        return NaN;
      };
      const norm = normalizeLatexText(stem);
      const exprM = norm.match(/\$([^$]*[a-zA-Z]\(\s*[+-]?\d+(?:\.\d+)?\s*\)[^$]*?)=/) ||
        norm.replace(/\$/g, '').match(/([0-9a-zA-Z+\-*/().\s*]*\b[a-zA-Z]\(\s*[+-]?\d+(?:\.\d+)?\s*\)[^\n=:;]*)=/);
      if (exprM) {
        let e = exprM[1];
        let allOk = true;
        e = e.replace(/\b([a-zA-Z])\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)/g, (_, fnL, xS) => {
          const v = evalGraph(Number(xS), fnL);
          if (!Number.isFinite(v)) { allOk = false; return 'NaN'; }
          return `(${v})`;
        });
        if (allOk) {
          const res = evalNumericExpr(e);
          if (Number.isFinite(res)) return makeNumericPlan(fmtCleanNum(res), [`Đọc giá trị từ đồ thị ⇒ kết quả = ${fmtCleanNum(res)}`]);
        }
      }
    }

    // 11b. `match-inputs-to-outputs-from-a-graph`: Find all x where g(x) = y0 (radio multiSelect OR input-number!)
    if (slug === 'match-inputs-to-outputs-from-a-graph' ||
        ((vg || alt) && /[a-zA-Z]\s*\(\s*(?:x|[a-z]|\[\[\u2603[^\]]+\]\])\s*\)\s*=\s*[+-]?\d+/i.test(normalizeLatexText(stem)))) {
      const yM = normalizeLatexText(stem).match(/[a-zA-Z]\s*\(\s*(?:[a-zA-Z]|\[\[\u2603[^\]]+\]\])\s*\)\s*=\s*([+-]?\d+(?:\.\d+)?)/);
      if (yM) {
        const yTarget = Number(yM[1]);
        const foundXs = [];
        const addX = (xv) => {
          const snapped = Math.round(xv * 2) / 2;
          if (!foundXs.some((u) => Math.abs(u - snapped) < 0.15)) foundXs.push(snapped);
        };
        if (vg?.closedCircles?.length) {
          for (const c of vg.closedCircles) {
            if (Math.abs(c.y - yTarget) < 0.2) addX(c.x);
          }
        }
        if (vg?.branches?.length) {
          for (const br of vg.branches) {
            for (let i = 0; i < br.length - 1; i++) {
              const [x1, y1] = br[i], [x2, y2] = br[i + 1];
              if (Math.abs(y1 - yTarget) < 0.12) addX(x1);
              if ((y1 - yTarget) * (y2 - yTarget) < 0) {
                const xCross = x1 + ((yTarget - y1) / (y2 - y1)) * (x2 - x1);
                addX(xCross);
              }
            }
          }
        } else if (alt) {
          const pw = parsePiecewiseFromAlt(alt);
          if (pw) {
            for (const [px, py] of pw.pts) {
              if (Math.abs(py - yTarget) < 0.2) addX(px);
            }
            if (!pw.isDiscrete) {
              for (let i = 0; i < pw.pts.length - 1; i++) {
                const [x1, y1] = pw.pts[i], [x2, y2] = pw.pts[i + 1];
                if ((y1 - yTarget) * (y2 - yTarget) < 0) {
                  addX(x1 + ((yTarget - y1) / (y2 - y1)) * (x2 - x1));
                }
              }
            }
          }
        }
        // Exclude open circles at (x, yTarget)
        const cleanXs = foundXs.filter((xv) => !(vg?.openCircles || []).some((oc) => Math.abs(oc.x - xv) < 0.2 && Math.abs(oc.y - yTarget) < 0.2));
        if (cleanXs.length > 0) {
          if (choices.length >= 2) {
            const hits = [];
            choices.forEach((ch, idx) => {
              if (ch.isNoneOfTheAbove || /không có đáp án/i.test(ch.text || '')) return;
              const cm = normalizeLatexText(ch.content || ch.latex || ch.text || '').match(/([+-]?\d+(?:\.\d+)?)/);
              if (cm && cleanXs.some((x) => Math.abs(x - Number(cm[1])) < 0.2)) hits.push(idx);
            });
            if (hits.length === 0) {
              const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án/i.test(c.text || ''));
              if (noneIdx !== -1) hits.push(noneIdx);
            }
            if (hits.length > 0) {
              return info.multipleSelect
                ? makeMultiRadioPlan(hits, choices, [`Trên đồ thị, y = ${yTarget} tại x ∈ {${cleanXs.join(', ')}}.`])
                : makeRadioPlan(hits[0], choices, [`Trên đồ thị, y = ${yTarget} tại x = ${cleanXs[0]}.`]);
            }
          } else {
            return makeNumericPlan(fmtCleanNum(cleanXs[0]), [`Trên đồ thị, y = ${yTarget} tại x = ${fmtCleanNum(cleanXs[0])}.`]);
          }
        }
      }
    }

    // 11c. `function-notation-in-context`: Interpret `P(a) = b` OR `P(a) = P(b)` / `P(a) > P(b)` (including variable args `T(20) = T(c)`)!
    if (slug === 'function-notation-in-context' ||
        (choices.length >= 2 && /biểu thị|biểu diễn|ý nghĩa|có nghĩa là gì|khẳng định.*đúng|mệnh đề/i.test(low) && /\b[A-Za-z]\s*\(\s*(?:[+-]?\d+(?:\.\d+)?|[a-zA-Z])\s*\)\s*(?:=|[<>])/.test(normalizeLatexText(stem)))) {
      const norm = normalizeLatexText(stem);
      // Check comparisons `T(20) = T(c)` / `P(a) > P(b)` / `P(a) < P(b)` FIRST so `T(20) = T(c)` isn't eaten by `eqM`!
      const cmpM = norm.match(/\b([A-Za-z])\s*\(\s*([+-]?\d+(?:\.\d+)?|[a-zA-Z])\s*\)\s*([<>=])\s*\1\s*\(\s*([+-]?\d+(?:\.\d+)?|[a-zA-Z])\s*\)/);
      if (cmpM) {
        const aVal = cmpM[2].toLowerCase(), op = cmpM[3], bVal = cmpM[4].toLowerCase();
        const scoredCmp = choices.map((ch, idx) => {
          const t = normalizeLatexText(ch.content || ch.text || '').toLowerCase();
          let s = 0;
          const hasA = new RegExp(`(?<![a-z0-9])${aVal}(?![a-z0-9])`).test(t);
          const hasB = new RegExp(`(?<![a-z0-9])${bVal}(?![a-z0-9])`).test(t);
          if (hasA) s += 2;
          if (hasB) s += 2;
          const idxA = t.search(new RegExp(`(?<![a-z0-9])${aVal}(?![a-z0-9])`));
          const idxB = t.search(new RegExp(`(?<![a-z0-9])${bVal}(?![a-z0-9])`));
          const aFirst = idxA !== -1 && idxB !== -1 && idxA < idxB;
          const moreRe = /nhiều(?:\s+\S+){0,3}\s+hơn|lớn(?:\s+\S+){0,2}\s+hơn|cao(?:\s+\S+){0,2}\s+hơn|mạnh(?:\s+\S+){0,2}\s+hơn|nhanh(?:\s+\S+){0,2}\s+hơn|dài(?:\s+\S+){0,2}\s+hơn|xa(?:\s+\S+){0,2}\s+hơn/;
          const lessRe = /ít(?:\s+\S+){0,3}\s+hơn|nhỏ(?:\s+\S+){0,2}\s+hơn|thấp(?:\s+\S+){0,2}\s+hơn|yếu(?:\s+\S+){0,2}\s+hơn|chậm(?:\s+\S+){0,2}\s+hơn|ngắn(?:\s+\S+){0,2}\s+hơn/;
          if (op === '=') {
            if (/bằng nhau|giống nhau|như nhau|có cùng|cùng số|cùng/.test(t)) s += 6;
            else s -= 2;
          } else if (op === '>') {
            if ((aFirst && moreRe.test(t)) || (!aFirst && lessRe.test(t))) s += 5;
            else s -= 3;
          } else if (op === '<') {
            if ((aFirst && lessRe.test(t)) || (!aFirst && moreRe.test(t))) s += 5;
            else s -= 3;
          }
          return { idx, s };
        }).sort((a, b) => b.s - a.s);
        if (scoredCmp[0] && scoredCmp[0].s >= 5 && (!scoredCmp[1] || scoredCmp[0].s > scoredCmp[1].s)) {
          return makeRadioPlan(scoredCmp[0].idx, choices, [`So sánh ${cmpM[1]}(${cmpM[2]}) ${op} ${cmpM[1]}(${cmpM[4]}) → đáp án ${String.fromCharCode(65 + scoredCmp[0].idx)}.`]);
        }
      }
      const eqM = norm.match(/\b([A-Za-z])\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*=\s*([+-]?\d+(?:\.\d+)?|[A-Za-z])(?!\s*\()/);
      if (eqM) {
        const inVal = eqM[2], outVal = eqM[3];
        const defSent = stem.split(/\.\s+|\n/)[0] || '';
        const unitWords = ['giây', 'phút', 'giờ', 'ngày', 'tuần', 'tháng', 'năm', 'mét', 'km', 'cm', 'lít', 'kg', 'độ', 'đồng', 'đô la', 'nghìn', 'triệu', 'người', 'học sinh', 'cây', 'quyển', 'vé', 'tầng', 'điểm', 'trang', 'bài', 'lần', 'lượt', '%'];
        const foundUnits = unitWords.filter((u) => defSent.toLowerCase().includes(u));
        const scored = choices.map((ch, idx) => {
          const t = normalizeLatexText(ch.content || ch.text || '').toLowerCase();
          let s = 0;
          if (t.includes(inVal.toLowerCase())) s += 2;
          if (t.includes(outVal.toLowerCase())) s += 2;
          const inRe = new RegExp(`(?:sau|khi|ở|tại|với|trong|lúc)[^.,;]{0,20}\\b${inVal.toLowerCase()}\\b`);
          if (inRe.test(t)) s += 3;
          const outRe = new RegExp(`(?:là|bằng|đạt|có|được|còn|khoảng)[^.,;]{0,20}\\b${outVal.toLowerCase()}\\b`);
          if (outRe.test(t)) s += 3;
          const swapIn = new RegExp(`(?:sau|khi|ở|tại|lúc)[^.,;]{0,15}\\b${outVal.toLowerCase()}\\b`);
          if (inVal !== outVal && swapIn.test(t)) s -= 4;
          if (foundUnits.some((u) => t.includes(u))) s += 1;
          return { idx, s };
        }).sort((a, b) => b.s - a.s);
        if (scored[0] && scored[0].s >= 5 && (!scored[1] || scored[0].s > scored[1].s)) {
          return makeRadioPlan(scored[0].idx, choices, [`Diễn giải ${eqM[1]}(${inVal}) = ${outVal}: đầu vào = ${inVal}, đầu ra = ${outVal} → đáp án ${String.fromCharCode(65 + scored[0].idx)}.`]);
        }
      }
    }

    // 11d. `interpret-quadratic-graph`: Verify statements about parabola vertex, monotonicity intervals, zero-input, y-intercept, and x-intercepts!
    if (slug === 'interpret-quadratic-graph' ||
        (choices.length >= 2 && (vg || alt) &&
         (/parabol|đồ thị|hàm số|hàm\s+\$[a-zA-Z]\$/i.test(low) || /parabola/i.test(alt)) &&
         (/parabola/i.test(alt) || /cao nhất|thấp nhất|chạm đất|ban đầu|cực đại|cực tiểu|mặt đất|lớn nhất|nhỏ nhất|càng lớn|càng nhiều|càng nhỏ|càng ít|khi không có/i.test(low + ' ' + choices.map((c) => c.text || c.content).join(' '))))) {
      let pts = (vg?.branches || []).flat();
      if (pts.length < 3 && alt) pts = extractSpokenPointsFromAlt(alt);
      if (pts.length >= 3) {
        const sortedPts = [...pts].sort((a, b) => a[0] - b[0]);
        let maxPt = sortedPts[0], minPt = sortedPts[0], yIntPt = sortedPts[0], posRootPt = null;
        for (const p of sortedPts) {
          if (p[1] > maxPt[1]) maxPt = p;
          if (p[1] < minPt[1]) minPt = p;
          if (Math.abs(p[0]) < Math.abs(yIntPt[0])) yIntPt = p;
          if (p[0] > 0.2 && (!posRootPt || Math.abs(p[1]) < Math.abs(posRootPt[1]))) posRootPt = p;
        }
        const xLeft = sortedPts[0][0], xRight = sortedPts[sortedPts.length - 1][0];
        const hasOpensDown = /opens?\s+down/i.test(alt);
        const hasOpensUp = /opens?\s+up/i.test(alt);
        const opensDown = hasOpensDown || (!hasOpensUp && (maxPt[1] > sortedPts[0][1] + 0.3 && maxPt[1] > sortedPts[sortedPts.length - 1][1] + 0.3));
        const vtx = (/vertex\s+at\b/i.test(alt) && pts.length >= 1) ? pts[0] : (opensDown ? maxPt : minPt);
        const snap1 = (v) => Math.round(v * 4) / 4;
        const vh = snap1(vtx[0]), vk = snap1(vtx[1]), y0 = snap1(yIntPt[1]);
        const rPos = posRootPt && Math.abs(posRootPt[1]) < 0.6 ? snap1(posRootPt[0]) : NaN;
        const yTol = Math.max(0.45, Math.abs(maxPt[1] - minPt[1]) * 0.03);
        const xTol = Math.max(0.35, Math.abs(xRight - xLeft) * 0.03);

        // Evaluate monotonicity & zero-input statements (`càng lớn/nhiều ... càng lớn/nhiều/nhỏ/ít` + `khi không có ... là V`)
        const evalParabolaStmt = (rawC) => {
          const t = normalizeLatexText(rawC).replace(/\*/g, '').toLowerCase();
          // A. "Khi không có X, Y là V" / "Khi X bằng 0, Y là V"
          if (/khi\s+không\s+có|khi\s+[^.,;]{1,25}\s+(?:bằng|=)\s*0\b/.test(t)) {
            // Strip exponent digits like `m^2` before reading the value!
            const tClean = t.replace(/\^\s*\{?\d+\}?/g, '');
            const nums = Array.from(tClean.matchAll(/([+-]?\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
            if (nums.length >= 1) {
              const claimedY = nums[nums.length - 1];
              return Math.abs(claimedY - y0) <= yTol;
            }
          }
          // B. Monotonicity: "càng lớn/nhiều/tăng ... càng lớn/nhiều/tăng/nhỏ/ít/giảm"
          const monoM = t.match(/càng\s+(lớn|nhiều|tăng|cao|dài|xa|nhỏ|ít|giảm|thấp)[^.,;]{0,65}?càng\s+(lớn|nhiều|tăng|cao|dài|xa|nhỏ|ít|giảm|thấp)/);
          if (monoM) {
            const xInc = /lớn|nhiều|tăng|cao|dài|xa/.test(monoM[1]);
            const yInc = /lớn|nhiều|tăng|cao|dài|xa/.test(monoM[2]);
            const claimSlopePos = (xInc === yInc);
            // Check domain restriction (`miễn là ... nhỏ hơn/ít hơn/lớn hơn/nhiều hơn T` OR `nếu ... ít hơn/nhỏ hơn/nhiều hơn/lớn hơn T`)
            const lessM = t.match(/(?:miễn là|nếu|khi)[^.,;]{0,45}?(?:nhỏ hơn|ít hơn|dưới|bé hơn|nhỏ hơn hoặc bằng)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/);
            const moreM = t.match(/(?:miễn là|nếu|khi)[^.,;]{0,45}?(?:lớn hơn|nhiều hơn|trên|lớn hơn hoặc bằng)\s*\$?([+-]?\d+(?:\.\d+)?)\$?/);
            const hasInteriorVertex = vh > xLeft + xTol && vh < xRight - xTol;
            if (!lessM && !moreM) {
              // Unrestricted global monotonicity on full graphed domain
              if (hasInteriorVertex) return false;
              const trueSlopePos = sortedPts[sortedPts.length - 1][1] > sortedPts[0][1];
              return claimSlopePos === trueSlopePos;
            }
            if (lessM) {
              const bound = Number(lessM[1]);
              if (bound > vh + xTol) return false; // Spans across vertex!
              const trueSlopeLeft = opensDown ? true : false;
              return claimSlopePos === trueSlopeLeft;
            }
            if (moreM) {
              const bound = Number(moreM[1]);
              if (bound < vh - xTol) return false; // Spans across vertex!
              const trueSlopeRight = opensDown ? false : true;
              return claimSlopePos === trueSlopeRight;
            }
          }
          return null;
        };

        const hits = [];
        let evaluatedAnyStructured = false;
        choices.forEach((ch, idx) => {
          const stRes = evalParabolaStmt(ch.content || ch.latex || ch.text || '');
          if (typeof stRes === 'boolean') {
            evaluatedAnyStructured = true;
            if (stRes) hits.push(idx);
            return;
          }
          const t = normalizeLatexText(ch.content || ch.text || '').replace(/\^\s*\{?\d+\}?/g, '').toLowerCase();
          const nums = Array.from(t.matchAll(/([+-]?\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
          if (nums.length === 0) return;
          const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= Math.max(0.6, yTol);
          if (/cao nhất|lớn nhất|tối đa|cực đại/.test(t) && opensDown) {
            if (nums.every((n) => near(n, vh) || near(n, vk))) hits.push(idx);
          } else if (/thấp nhất|nhỏ nhất|tối thiểu|cực tiểu/.test(t) && !opensDown) {
            if (nums.every((n) => near(n, vh) || near(n, vk))) hits.push(idx);
          } else if (/ban đầu|lúc đầu|bắt đầu|khi.*0/.test(t)) {
            if (nums.some((n) => near(n, y0))) hits.push(idx);
          } else if (/chạm đất|mặt đất|rơi xuống|hết|bằng 0/.test(t) && Number.isFinite(rPos)) {
            if (nums.some((n) => near(n, rPos))) hits.push(idx);
          }
        });
        if (hits.length === 0 && !evaluatedAnyStructured) {
          choices.forEach((ch, idx) => {
            const t = normalizeLatexText(ch.content || ch.text || '').toLowerCase();
            const nums = Array.from(t.matchAll(/([+-]?\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
            if (nums.length !== 1) return;
            const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= Math.max(0.6, yTol);
            if (/sau bao nhiêu|thời điểm|khi nào|lúc nào/.test(low) && /cao nhất|lớn nhất|cực đại/.test(low)) {
              if (near(nums[0], vh)) hits.push(idx);
            } else if (/độ cao lớn nhất|cao nhất là|giá trị lớn nhất/.test(low)) {
              if (near(nums[0], vk)) hits.push(idx);
            } else if (/chạm đất|mặt đất/.test(low) && Number.isFinite(rPos)) {
              if (near(nums[0], rPos)) hits.push(idx);
            }
          });
        }
        if (hits.length > 0) {
          return info.multipleSelect
            ? makeMultiRadioPlan(hits, choices, [`Parabol mở ${opensDown ? 'xuống' : 'lên'}, đỉnh (${vh}; ${vk}), tung độ gốc ${y0}${Number.isFinite(rPos) ? `, nghiệm dương ${rPos}` : ''}.`])
            : makeRadioPlan(hits[0], choices, [`Khớp đặc trưng parabol đỉnh (${vh}; ${vk}).`]);
        }
      }
    }

    // 12. `increasing-decreasing-intervals-of-functions`
    if (slug === 'increasing-decreasing-intervals-of-functions' || (/đồng biến|nghịch biến/i.test(low) && choices.length >= 2 && (vg || alt))) {
      const wantInc = /đồng biến|increasing/i.test(low);
      const ge = root.KAVGraphieEngine;
      const evalMonoX = (x) => {
        if (vg?.isVectorGraph && ge?.queryVectorGraphAtX) return ge.queryVectorGraphAtX(vg, x)?.fVal;
        if (alt) {
          const pw = parsePiecewiseFromAlt(alt);
          if (pw) return pw.evalAt(x);
        }
        return NaN;
      };
      if ((vg?.isVectorGraph && ge?.queryVectorGraphAtX) || alt) {
        const hits = [];
        const altMonoDir = [];
        if (alt) {
          for (const m of alt.matchAll(/(increas\w*|decreas\w*)[^.]{0,60}?(?:from\s+)?x\s*(?:equals|=)\s*([a-z0-9\s-]+?)\s+(?:to|through)\s+(?:x\s*(?:equals|=)\s*)?([a-z0-9\s-]+)/gi)) {
            const isIncSeg = /increas/i.test(m[1]);
            const loV = parseEnglishSpokenNumber(m[2].trim());
            const hiV = parseEnglishSpokenNumber(m[3].trim());
            if (Number.isFinite(loV) && Number.isFinite(hiV)) altMonoDir.push({ isInc: isIncSeg, lo: Math.min(loV, hiV), hi: Math.max(loV, hiV) });
          }
        }
        choices.forEach((ch, idx) => {
          if (ch.isNoneOfTheAbove || /không có đáp án/i.test(ch.text || '')) return;
          const iv = parseRealInterval(ch.content || ch.latex || ch.text || '');
          if (!iv) return;
          if (altMonoDir.length > 0) {
            const matchedSeg = altMonoDir.find((seg) => seg.isInc === wantInc && Number.isFinite(iv.lo) && Number.isFinite(iv.hi) && iv.lo >= seg.lo - 0.1 && iv.hi <= seg.hi + 0.1);
            if (matchedSeg) { hits.push(idx); return; }
          }
          if (!Number.isFinite(iv.lo) || !Number.isFinite(iv.hi)) return;
          let monoOk = true;
          let prevY = null;
          for (let k = 0; k <= 10; k++) {
            const x = iv.lo + (k / 10) * (iv.hi - iv.lo);
            const y = evalMonoX(x);
            if (!Number.isFinite(y)) continue;
            if (prevY !== null) {
              if (wantInc && y < prevY - 0.05) { monoOk = false; break; }
              if (!wantInc && y > prevY + 0.05) { monoOk = false; break; }
            }
            prevY = y;
          }
          if (monoOk && prevY !== null) hits.push(idx);
        });
        if (hits.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án/i.test(c.text || ''));
          if (noneIdx !== -1) hits.push(noneIdx);
        }
        if (hits.length > 0) {
          return info.multipleSelect
            ? makeMultiRadioPlan(hits, choices, [`Kiểm tra tính ${wantInc ? 'đồng biến' : 'nghịch biến'} trên từng khoảng.`])
            : makeRadioPlan(hits[0], choices, [`Khoảng ${wantInc ? 'đồng biến' : 'nghịch biến'}.`]);
        }
      }
    }

    // 13. `solve-square-root-equations-basic` & `solve-square-root-equations-advanced` (supports `\sqrt` on EITHER side of `=`!)
    if (slug === 'solve-square-root-equations-basic' || slug === 'solve-square-root-equations-advanced' || /\\sqrt\{[^}]*[a-zA-Z]/.test(stem)) {
      const norm = normalizeLatexText(stem);
      const eqCand = Array.from(norm.matchAll(/\$([^$]+=[^$]+)\$/g))
        .map((m) => m[1])
        .find((eq) => /\\sqrt\{[^}]+\}/.test(eq));
      if (eqCand) {
        const [lhs, rhs] = eqCand.split('=');
        const eqNoCmds = eqCand.replace(/\\[a-zA-Z]+/g, ' ');
        const varName = (eqNoCmds.match(/(?<![a-zA-Z])([a-zA-Z])(?![a-zA-Z])/) || ['', 'x'])[1];
        const evalResidual = (xv) => {
          // Verify all radicands >= 0
          for (const sm of eqCand.matchAll(/\\sqrt\{([^}]+)\}/g)) {
            const rv = evalNumericExpr(sm[1], { [varName]: xv });
            if (!Number.isFinite(rv) || rv < -1e-7) return NaN;
          }
          const l = evalNumericExpr(lhs, { [varName]: xv });
          const r = evalNumericExpr(rhs, { [varName]: xv });
          return Number.isFinite(l) && Number.isFinite(r) ? l - r : NaN;
        };

        // If radio choices exist, test EVERY numeric choice directly by exact substitution!
        if (choices.length >= 2) {
          const hits = [];
          choices.forEach((ch, idx) => {
            if (/vô nghiệm|không có nghiệm|no solution/i.test(ch.text || ch.content || '')) return;
            const rawC = normalizeLatexText(ch.content || ch.latex || ch.text || '');
            const cValM = rawC.match(/=\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))/);
            const xv = parseMathNumber(cValM ? cValM[1] : rawC);
            if (Number.isFinite(xv)) {
              const res = evalResidual(xv);
              if (Number.isFinite(res) && Math.abs(res) < 1e-4) hits.push(idx);
            }
          });
          if (hits.length === 0) {
            const noSol = choices.findIndex((c) => /vô nghiệm|không có nghiệm|no solution/i.test(c.text || c.content || ''));
            if (noSol !== -1) hits.push(noSol);
          }
          if (hits.length > 0) {
            return info.multipleSelect
              ? makeMultiRadioPlan(hits, choices, [`Thử nghiệm trực tiếp và kiểm tra điều kiện căn thức ≥ 0.`])
              : makeRadioPlan(hits[0], choices, [`Nghiệm thỏa mãn phương trình chứa căn.`]);
          }
        }

        // Numeric input: solve cleanly via sign-change + rational root scan over [-50, 50] + bisection!
        const roots = [];
        const addRoot = (r) => {
          if (!Number.isFinite(r) || Math.abs(evalResidual(r)) > 1e-4) return;
          if (!roots.some((o) => Math.abs(o - r) < 1e-3)) roots.push(r);
        };
        // Check exact integers and small fractions first
        for (let den = 1; den <= 12; den++) {
          for (let num = -40 * den; num <= 40 * den; num++) {
            const xv = num / den;
            if (Math.abs(evalResidual(xv)) < 1e-6) addRoot(xv);
          }
          if (roots.length > 0) break;
        }
        // Bisection scan if no small rational found
        if (roots.length === 0) {
          let prevX = -50, prevY = evalResidual(-50);
          for (let x = -49.5; x <= 50; x += 0.5) {
            const y = evalResidual(x);
            if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y <= 0) {
              let lo = prevX, hi = x, flo = prevY;
              for (let it = 0; it < 40; it++) {
                const mid = (lo + hi) / 2;
                const fm = evalResidual(mid);
                if (!Number.isFinite(fm)) break;
                if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
              }
              addRoot((lo + hi) / 2);
            }
            prevX = x; prevY = y;
          }
        }
        if (roots.length >= 1) {
          return makeNumericPlan(fmtCleanNum(roots[0]), [`Giải phương trình chứa căn và kiểm tra ĐKXĐ ⇒ ${varName} = ${fmtCleanNum(roots[0])}`]);
        }
      }
    }

    return null;
  }

  // =========================================================================
  // 9. CHAPTER 7: Phương pháp tọa độ trong mặt phẳng Oxy (9 exercises)
  // =========================================================================
  function parseLinearEquationXY(rawStr) {
    const s = normalizeLatexText(rawStr).replace(/\$/g, '').trim();
    const parts = s.split('=');
    if (parts.length !== 2) return null;
    const [lhs, rhs] = parts;
    const diff = (x, y) => evalNumericExpr(lhs, { x, y }) - evalNumericExpr(rhs, { x, y });
    const f00 = diff(0, 0), f10 = diff(1, 0), f01 = diff(0, 1);
    if (![f00, f10, f01].every(Number.isFinite)) return null;
    // a*x + b*y = c
    const a = f10 - f00, b = f01 - f00, c = -f00;
    if (Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9) return null;
    return { a, b, c };
  }

  function parseCircleEquation(stem) {
    const norm = normalizeLatexText(stem);
    // Find equation containing x^2 or (x±h)^2 and =
    const eqM = norm.match(/\$([^$]*(?:x\s*\^\s*\{?2\}?|\(\s*x[^)]*\)\s*\^\s*\{?2\}?)[^$]*=[^$]+)\$/);
    if (!eqM) return null;
    const [lhs, rhs] = eqM[1].split('=');
    const f = (x, y) => evalNumericExpr(lhs, { x, y }) - evalNumericExpr(rhs, { x, y });
    // f(x, y) = A*(x^2 + y^2) + D*x + E*y + F
    const f00 = f(0, 0), f10 = f(1, 0), fm10 = f(-1, 0), f01 = f(0, 1), f0m1 = f(0, -1);
    if (![f00, f10, fm10, f01, f0m1].every(Number.isFinite)) return null;
    const Ax = (f10 + fm10) / 2 - f00;
    const Ay = (f01 + f0m1) / 2 - f00;
    if (Math.abs(Ax) < 1e-9 || Math.abs(Ax - Ay) > 1e-5) return null;
    const D = (f10 - fm10) / 2 / Ax;
    const E = (f01 - f0m1) / 2 / Ax;
    const F = f00 / Ax;
    const h = -D / 2;
    const k = -E / 2;
    const r2 = h * h + k * k - F;
    if (r2 <= 0) return null;
    return { h, k, r2, r: Math.sqrt(r2) };
  }

  function parseCircleFeaturesFromTextOrAlt(info) {
    const stem = getStemText(info);
    const norm = normalizeLatexText(stem);
    const alt = getAllAlts(info).join(' ');

    // 1. From equation directly
    const fromEq = parseCircleEquation(stem);
    if (fromEq) return fromEq;

    // 2. From Vietnamese prose: diameter endpoints OR explicit center (h; k) and radius r OR point (px; py)
    const diamM = norm.match(/đường kính[^(\n]*\(\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*[;,]\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*\)[^(]*\(\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*[;,]\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*\)/i);
    if (diamM) {
      const x1 = parseMathNumber(diamM[1]), y1 = parseMathNumber(diamM[2]);
      const x2 = parseMathNumber(diamM[3]), y2 = parseMathNumber(diamM[4]);
      if ([x1, y1, x2, y2].every(Number.isFinite)) {
        const h = (x1 + x2) / 2, k = (y1 + y2) / 2;
        const r2 = (x1 - h) ** 2 + (y1 - k) ** 2;
        if (r2 > 0) return { h, k, r2, r: Math.sqrt(r2) };
      }
    }
    const centerM = norm.match(/tâm(?:(?!(?:đi qua|nằm trên|\?|\[|\bvới\b|\bbán kính\b)).){0,28}\(\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*[;,]\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*\)/i);
    if (centerM) {
      const h = parseMathNumber(centerM[1]), k = parseMathNumber(centerM[2]);
      const radM = norm.match(/bán kính\s*(?:bằng|là|=)?\s*\$?([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}|\\sqrt\{\d+\}))\$?/i);
      if (radM) {
        const r = parseMathNumber(radM[1]);
        if (Number.isFinite(r) && r > 0) return { h, k, r, r2: r * r };
      }
      const ptM = norm.match(/đi qua[^(\n]*\(\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*[;,]\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\)/i);
      if (ptM) {
        const px = parseMathNumber(ptM[1]), py = parseMathNumber(ptM[2]);
        if (Number.isFinite(px) && Number.isFinite(py)) {
          const r2 = (px - h) ** 2 + (py - k) ** 2;
          return { h, k, r2, r: Math.sqrt(r2) };
        }
      }
    }

    // 3. From Graphie English alt text ("has a center of zero, three and a point ... negative one point five, three" OR "passes through points ... on opposite sides")
    if (alt) {
      const pts = extractSpokenPointsFromAlt(alt);
      if (/opposite sides|diameter/i.test(alt) && pts.length >= 2) {
        const h = (pts[0][0] + pts[1][0]) / 2;
        const k = (pts[0][1] + pts[1][1]) / 2;
        const r2 = (pts[0][0] - h) ** 2 + (pts[0][1] - k) ** 2;
        return { h, k, r2, r: Math.sqrt(r2) };
      }
      if (/center/i.test(alt) && pts.length >= 2) {
        const [h, k] = pts[0], [px, py] = pts[1];
        const r2 = (px - h) ** 2 + (py - k) ** 2;
        return { h, k, r2, r: Math.sqrt(r2) };
      }
      if (/center/i.test(alt) && pts.length === 1) {
        const [h, k] = pts[0];
        const ptM = norm.match(/đi qua[^(\n]*\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/i);
        if (ptM) {
          const px = Number(ptM[1]), py = Number(ptM[2]);
          const r2 = (px - h) ** 2 + (py - k) ** 2;
          return { h, k, r2, r: Math.sqrt(r2) };
        }
      }
    }

    // 4. From Graphie vector `bigCircleMath`
    const vg = info?.vectorGraphs?.[0] || info?.graphieData;
    if (vg?.bigCircleMath) {
      const h = Math.round(vg.bigCircleMath.cx * 2) / 2;
      const k = Math.round(vg.bigCircleMath.cy * 2) / 2;
      const r = Math.round(vg.bigCircleMath.rx * 2) / 2;
      if (r > 0) return { h, k, r, r2: r * r };
    }
    return null;
  }

  function solveCoordinateGeomCh7(info, slug) {
    const stem = getStemText(info);
    const low = stem.toLowerCase();
    const choices = info?.choices || [];

    // 1. `graph-from-standard-form-equation` (`grapher` linear on Mafs)
    if (slug === 'graph-from-standard-form-equation' || (info?.grapher?.availableTypes?.includes('linear'))) {
      const eqM = normalizeLatexText(stem).match(/\$([^$]+=[^$]+)\$/);
      const lin = eqM ? parseLinearEquationXY(eqM[1]) : null;
      if (lin) {
        const range = info?.grapher?.range || [[-10, 10], [-10, 10]];
        const [rx, ry] = range;
        const intPts = [];
        for (let x = Math.ceil(rx[0]); x <= Math.floor(rx[1]); x++) {
          if (Math.abs(lin.b) > 1e-9) {
            const y = (lin.c - lin.a * x) / lin.b;
            if (y >= ry[0] && y <= ry[1] && Math.abs(y - Math.round(y)) < 1e-6) {
              intPts.push([x, Math.round(y)]);
            }
          }
        }
        if (intPts.length < 2 && Math.abs(lin.b) > 1e-9) {
          // Half-integer fallback scan when no 2 integer lattice points fall inside range
          for (let x = rx[0]; x <= rx[1] + 1e-6; x += 0.5) {
            const y = (lin.c - lin.a * x) / lin.b;
            if (y >= ry[0] && y <= ry[1] && Math.abs(y * 2 - Math.round(y * 2)) < 1e-5) {
              intPts.push([Math.round(x * 2) / 2, Math.round(y * 2) / 2]);
            }
          }
        }
        if (intPts.length < 2 && Math.abs(lin.a) > 1e-9) {
          // Vertical line x = c/a
          const xv = lin.c / lin.a;
          intPts.push([xv, 0], [xv, 5]);
        }
        if (intPts.length >= 2) {
          // Pick two well-separated points (prefer intercepts if present!)
          const p1 = intPts.find((p) => p[0] === 0 || p[1] === 0) || intPts[0];
          const p2 = [...intPts].reverse().find((p) => Math.hypot(p[0] - p1[0], p[1] - p1[1]) >= 2) || intPts[intPts.length - 1];
          return {
            ok: true,
            action: 'grapher',
            plotType: 'linear',
            coords: [p1, p2],
            asymptote: [],
            range,
            steps: [`Đường thẳng ${eqM[1]} đi qua (${p1[0]}; ${p1[1]}) và (${p2[0]}; ${p2[1]}).`]
          };
        }
      }
    }

    // 2. `converting_between_slope_intercept_and_standard_form`
    if (slug === 'converting_between_slope_intercept_and_standard_form' || (/dạng chuẩn|dạng hệ số góc/i.test(low) && choices.length >= 2)) {
      const eqM = normalizeLatexText(stem).match(/\$([^$]+=[^$]+)\$/);
      const target = eqM ? parseLinearEquationXY(eqM[1]) : null;
      if (target) {
        const wantStd = /dạng chuẩn|ax\s*\+\s*by\s*=\s*c/i.test(low);
        const matches = [];
        choices.forEach((ch, idx) => {
          const raw = normalizeLatexText(ch.content || ch.latex || ch.text || '');
          const cLin = parseLinearEquationXY(raw);
          if (!cLin) return;
          const ratio = Math.abs(target.a) > 1e-9 ? cLin.a / target.a : cLin.b / target.b;
          if (!Number.isFinite(ratio) || Math.abs(ratio) < 1e-9) return;
          if (Math.abs(cLin.a - ratio * target.a) > 1e-4 || Math.abs(cLin.b - ratio * target.b) > 1e-4 || Math.abs(cLin.c - ratio * target.c) > 1e-4) return;
          const bare = raw.replace(/\$/g, '').replace(/\{\s*([+-]?\d+(?:\.\d+)?)\s*\}/g, '$1').trim();
          const isStdForm = /^[+-]?\d*\s*x\s*[+-]\s*\d*\s*y\s*=/i.test(bare);
          const isSlopeInt = /^y\s*=/i.test(bare);
          if (wantStd ? isStdForm : isSlopeInt) {
            matches.push({ idx, posA: cLin.a > 0 ? 1 : 0 });
          }
        });
        if (matches.length > 0) {
          matches.sort((u, v) => v.posA - u.posA);
          const hit = matches[0].idx;
          return makeRadioPlan(hit, choices, [`Biến đổi phương trình về dạng ${wantStd ? 'chuẩn Ax+By=C' : 'hệ số góc y=mx+b'} → đáp án ${String.fromCharCode(65 + hit)}.`]);
        }
      }
    }

    // 3. Circle Graphing (`graph-a-circle-according-to-its-features`, `graphing_circles`, `graphing_circles_2`)
    if (slug === 'graph-a-circle-according-to-its-features' || slug === 'graphing_circles' || slug === 'graphing_circles_2' ||
        info?.grapher?.availableTypes?.includes('circle') || (info?.widgetType === 'grapher' && /đường tròn/i.test(low))) {
      const circ = parseCircleFeaturesFromTextOrAlt(info);
      if (circ) {
        const range = info?.grapher?.range || [[-10, 10], [-10, 10]];
        return {
          ok: true,
          action: 'grapher',
          plotType: 'circle',
          center: [circ.h, circ.k],
          radius: circ.r,
          coords: [[circ.h, circ.k], [circ.h + circ.r, circ.k]],
          asymptote: [],
          range,
          steps: [`Vẽ đường tròn tâm I(${fmtCleanNum(circ.h)}; ${fmtCleanNum(circ.k)}), bán kính R = ${fmtCleanNum(circ.r)}.`]
        };
      }
    }

    // 4. `write-the-equation-of-a-circle` (`expression` input)
    if (slug === 'write-the-equation-of-a-circle' || (/viết phương trình.*đường tròn/i.test(low) && (info?.widgetType === 'expression' || ((info?.inputCount || 0) <= 1 && choices.length === 0)))) {
      const circ = parseCircleFeaturesFromTextOrAlt(info);
      if (circ) {
        const fmtPart = (vName, c) => {
          if (Math.abs(c) < 1e-9) return `${vName}^2`;
          const s = fmtCleanNum(Math.abs(c));
          return c > 0 ? `(${vName}-${s})^2` : `(${vName}+${s})^2`;
        };
        const floatToFracLatex = (v) => {
          if (Math.abs(v - Math.round(v)) < 1e-7) return String(Math.round(v));
          for (let den = 2; den <= 144; den++) {
            const num = Math.round(v * den);
            if (Math.abs(v - num / den) < 1e-6) return fracLatex(num, den);
          }
          return fmtCleanNum(v);
        };
        const r2Str = floatToFracLatex(circ.r2);
        const eq = `${fmtPart('x', circ.h)}+${fmtPart('y', circ.k)}=${r2Str}`;
        return makeExprPlan(eq, [`Tâm (${fmtCleanNum(circ.h)}; ${fmtCleanNum(circ.k)}), R² = ${r2Str} ⇒ ${eq}`]);
      }
    }

    // 5. `find-the-features-of-a-circle-from-its-graph` (dual radio groups: center + radius)
    if (slug === 'find-the-features-of-a-circle-from-its-graph' || (info?.radioGroups?.length >= 2 && /tâm của đường tròn/i.test(low))) {
      const circ = parseCircleFeaturesFromTextOrAlt(info);
      if (circ && info?.radioGroups?.length >= 2) {
        const g0 = info.radioGroups[0], g1 = info.radioGroups[1];
        const idx0 = g0.findIndex((c) => {
          const p = extractPointPair(c.content || c.latex || c.text || '');
          return p && Math.abs(p[0] - circ.h) < 0.15 && Math.abs(p[1] - circ.k) < 0.15;
        });
        const idx1 = g1.findIndex((c) => {
          const v = parseMathNumber(c.content || c.latex || c.text || '');
          return Number.isFinite(v) && Math.abs(v - circ.r) < 0.1;
        });
        if (idx0 !== -1 && idx1 !== -1) {
          return {
            ok: true,
            action: 'multi_widget',
            radioGroups: [idx0, idx1],
            steps: [`Tâm I(${fmtCleanNum(circ.h)}; ${fmtCleanNum(circ.k)}), bán kính R = ${fmtCleanNum(circ.r)}.`]
          };
        }
      }
    }

    // 6. `equation_of_a_circle_1` & `equation_of_a_circle_2` (3 numeric inputs: h, k, r)
    if (slug === 'equation_of_a_circle_1' || slug === 'equation_of_a_circle_2' || (/tìm tọa độ tâm.*bán kính/i.test(low) && (info?.inputCount || 0) >= 3)) {
      const circ = parseCircleEquation(stem);
      if (circ) {
        const rStr = Math.abs(circ.r - Math.round(circ.r)) < 1e-6
          ? String(Math.round(circ.r))
          : Math.abs(circ.r2 - Math.round(circ.r2)) < 1e-6
            ? simplifySqrt(Math.round(circ.r2)).latex
            : roundToStr(circ.r, 2);
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [fmtCleanNum(circ.h), fmtCleanNum(circ.k), rStr],
          steps: [`Tâm I(${fmtCleanNum(circ.h)}; ${fmtCleanNum(circ.k)}), R = ${rStr}`]
        };
      }
    }

    return null;
  }

  // =========================================================================
  // 10. CHAPTER 8 & CHAPTER 10: Đại số tổ hợp & Nhị thức Newton (6 exercises)
  // =========================================================================
  function solveBinomialTheorem(info, slug) {
    const stem = getStemText(info);
    const norm = normalizeLatexText(stem);
    // Match `(A ± B)^n`
    const binM = norm.match(/\(\s*([^()]+?)\s*\)\s*\^\s*\{?(\d+)\}?/);
    if (!binM) return null;
    const inner = binM[1].trim();
    const n = parseInt(binM[2], 10);
    if (!Number.isFinite(n) || n < 1 || n > 15) return null;

    // Split inner into 2 additive terms (respecting braces)
    let splitIdx = -1, depth = 0;
    for (let i = 1; i < inner.length; i++) {
      const ch = inner[i];
      if (ch === '{' || ch === '(') depth++;
      else if (ch === '}' || ch === ')') depth--;
      else if (depth === 0 && (ch === '+' || ch === '-')) { splitIdx = i; break; }
    }
    if (splitIdx === -1) return null;
    const termA = inner.slice(0, splitIdx).trim();
    const termB = inner.slice(splitIdx).trim();

    // Parse monomial `coeff * var^pow` (supports `\frac{c}{d*v^p}`, `\frac{a*v^p}{d}`, and `coeff*v1^p1*v2^p2`!)
    const parseMono = (tStr) => {
      const s = tStr.replace(/^\+/, '').replace(/\s+/g, '');
      // Check `\frac{num}{d*var^p}` e.g. `\frac{1}{m}`, `-\frac{2}{3x^2}`
      const invM = s.match(/^([+-])?\\frac\{([+-]?\d+(?:\.\d+)?)\}\{(\d+)?([a-zA-Z])(?:\^\{?(\d+)\}?)?\}$/);
      if (invM) {
        const denC = invM[3] ? Number(invM[3]) : 1;
        const c = ((invM[1] === '-' ? -1 : 1) * Number(invM[2])) / denC;
        return { coeff: c, vars: { [invM[4]]: -(invM[5] ? parseInt(invM[5], 10) : 1) } };
      }
      // Check `\frac{a*var^p}{d}` e.g. `\frac{x}{2}`, `-\frac{3x^2}{4}`
      const varNumM = s.match(/^([+-])?\\frac\{([+-]?\d*)([a-zA-Z])(?:\^\{?(\d+)\}?)?\}\{([+-]?\d+(?:\.\d+)?)\}$/);
      if (varNumM) {
        const rawN = varNumM[2];
        const numC = rawN === '' || rawN === '+' ? 1 : rawN === '-' ? -1 : Number(rawN);
        const c = ((varNumM[1] === '-' ? -1 : 1) * numC) / Number(varNumM[5]);
        return { coeff: c, vars: { [varNumM[3]]: varNumM[4] ? parseInt(varNumM[4], 10) : 1 } };
      }
      // General `coeff * var1^p1 * var2^p2`
      const cM = s.match(/^([+-]?(?:\d+(?:\.\d+)?|\\frac\{[+-]?\d+(?:\.\d+)?\}\{[+-]?\d+(?:\.\d+)?\})?)/);
      const rawC = cM ? cM[1] : '';
      const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : parseMathNumber(rawC);
      const rest = s.slice(rawC.length);
      const vars = {};
      for (const vm of rest.matchAll(/([a-zA-Z])(?:\^\{?([+-]?\d+)\}?)?/g)) {
        const vn = vm[1];
        const vp = vm[2] ? parseInt(vm[2], 10) : 1;
        vars[vn] = (vars[vn] || 0) + vp;
      }
      return Number.isFinite(coeff) ? { coeff, vars } : null;
    };

    const mA = parseMono(termA), mB = parseMono(termB);
    if (!mA || !mB) return null;

    // Expand all k = 0..n
    const terms = [];
    for (let k = 0; k <= n; k++) {
      const binC = Number(combBig(n, k));
      const coeff = binC * Math.pow(mA.coeff, n - k) * Math.pow(mB.coeff, k);
      const vars = {};
      for (const [v, p] of Object.entries(mA.vars)) vars[v] = (vars[v] || 0) + p * (n - k);
      for (const [v, p] of Object.entries(mB.vars)) vars[v] = (vars[v] || 0) + p * k;
      for (const v of Object.keys(vars)) if (vars[v] === 0) delete vars[v];
      terms.push({ k, coeff, vars });
    }

    const coeffToLatex = (val) => {
      if (Math.abs(val - Math.round(val)) < 1e-7) return String(Math.round(val));
      for (let den = 2; den <= 512; den++) {
        const num = Math.round(val * den);
        if (Math.abs(val - num / den) < 1e-6) return fracLatex(num, den);
      }
      return fmtCleanNum(val);
    };

    // Mode 1: Find coefficient of specific power (`binomial-theorem-8-2`: "Tìm hệ số của $x^3$" OR "số hạng không chứa $x$ / số hạng tự do")
    if (slug === 'binomial-theorem-8-2' || /tìm hệ số của|số hạng không chứa|số hạng tự do/i.test(stem)) {
      const wantConst = /không chứa|số hạng tự do/i.test(stem);
      const targetM = norm.match(/hệ số của\s*\$([^$]+)\$/i);
      const tgt = wantConst ? { coeff: 1, vars: {} } : (targetM ? parseMono(targetM[1]) : null);
      if (tgt) {
        const hit = terms.find((t) => {
          const k1 = Object.keys(t.vars).sort(), k2 = Object.keys(tgt.vars).sort();
          return k1.length === k2.length && k1.every((v, i) => v === k2[i] && t.vars[v] === tgt.vars[v]);
        });
        if (hit) {
          const ansStr = fmtCleanNum(hit.coeff);
          if (info?.choices?.length >= 2) {
            const ci = info.choices.findIndex((c) => Math.abs(parseMathNumber(c.content || c.latex || c.text || '') - hit.coeff) < 1e-4);
            if (ci !== -1) return makeRadioPlan(ci, info.choices, [`Hệ số cần tìm = ${ansStr} → đáp án ${String.fromCharCode(65 + ci)}.`]);
          }
          return makeNumericPlan(ansStr, [`Số hạng C(${n},${hit.k})·(${termA})^${n - hit.k}·(${termB})^${hit.k} có hệ số = ${ansStr}`]);
        }
      }
    }

    // Mode 2: Full binomial expansion (`binomial-theorem`, Ch10)
    const latexTerms = [];
    for (const t of terms) {
      if (Math.abs(t.coeff) < 1e-9) continue;
      const sign = t.coeff < 0 ? '-' : (latexTerms.length > 0 ? '+' : '');
      const absC = Math.abs(t.coeff);
      const posVars = [], negVars = [];
      for (const [v, p] of Object.entries(t.vars).sort()) {
        if (p > 0) posVars.push(p === 1 ? v : `${v}^{${p}}`);
        else if (p < 0) negVars.push(p === -1 ? v : `${v}^{${-p}}`);
      }
      const cStr = coeffToLatex(absC);
      if (negVars.length > 0) {
        const numPart = (Math.abs(absC - 1) < 1e-7 && posVars.length > 0) ? posVars.join('') : `${cStr}${posVars.join('')}`;
        latexTerms.push(`${sign}\\frac{${numPart}}{${negVars.join('')}}`);
      } else {
        const varPart = posVars.join('');
        latexTerms.push(varPart ? `${sign}${Math.abs(absC - 1) < 1e-7 ? '' : cStr}${varPart}` : `${sign}${cStr}`);
      }
    }
    const expanded = latexTerms.join('');
    if (expanded) {
      return makeExprPlan(expanded, [`Khai triển Nhị thức Newton (${inner})^${n} = ${expanded}`]);
    }
    return null;
  }

  function solveCombinatoricsCh8(info, slug) {
    if (slug === 'binomial-theorem-8-2' || slug === 'binomial-theorem') {
      return solveBinomialTheorem(info, slug);
    }
    const stem = getStemText(info).replace(/\[\[☃[^\]]*\]\]/g, '');
    const low = stem.toLowerCase();
    const norm = normalizeLatexText(stem);

    // 1. Anagram / permutations of letters of a word ("sắp xếp các chữ cái trong từ SASSY")
    const wordM = stem.match(/(?:trong từ|của từ)\s*\*?\*?([A-ZÀ-Ỹ]{3,15})\*?\*?/);
    if (wordM && /chữ cái|sắp xếp/i.test(low)) {
      const letters = wordM[1].toUpperCase().split('');
      const counts = {};
      for (const ch of letters) counts[ch] = (counts[ch] || 0) + 1;
      let res = factorialBig(letters.length);
      for (const c of Object.values(counts)) res /= factorialBig(c);
      return makeNumericPlan(res.toString(), [`Hoán vị lặp của "${wordM[1]}": ${letters.length}! / (${Object.values(counts).map((c) => `${c}!`).join('·')}) = ${res}`]);
    }

    // 1b. Divisibility inclusion-exclusion ("từ A đến B chia hết cho d1 hoặc d2")
    const divRangeM = norm.match(/từ\s*\$?(\d+)\$?\s*(?:đến|tới)\s*\$?(\d+)\$?[^?\n]*chia hết cho\s*([^\n?.*]+)/i);
    if (divRangeM) {
      const lo = parseInt(divRangeM[1], 10);
      const hi = parseInt(divRangeM[2], 10);
      const divs = Array.from(divRangeM[3].matchAll(/\$?(\d+)\$?/g)).map((m) => parseInt(m[1], 10)).filter((d) => d > 0);
      if (lo <= hi && divs.length >= 1 && divs.length <= 2) {
        const countDiv = (d) => Math.floor(hi / d) - Math.floor((lo - 1) / d);
        let ans = countDiv(divs[0]);
        if (divs.length === 2) {
          const [d1, d2] = divs;
          const lcm = (d1 * d2) / gcdInt(d1, d2);
          ans = countDiv(d1) + countDiv(d2) - countDiv(lcm);
        }
        return makeNumericPlan(String(ans), [`Số lượng trong [${lo}; ${hi}] chia hết cho ${divs.join(' hoặc ')} = ${ans}`]);
      }
    }

    // 1c. Array/table item-list combinations/permutations (e.g. `\begin{array}{|c|c|c|} ... \end{array}` with 6 toppings, pick 3 -> C(6,3)=20!)
    const arrM = stem.match(/\\begin\{array\}\{[^}]*\}([\s\S]*?)\\end\{array\}/);
    if (arrM) {
      const arrCells = arrM[1]
        .replace(/\\hline/g, '')
        .split(/\\\\|&/)
        .map((c) => normalizeLatexText(c).replace(/\$/g, '').trim())
        .filter((c) => c.length >= 1);
      if (arrCells.length >= 2) {
        const kM = normalizeLatexText(stem.replace(arrM[0], ' ')).match(/(?:chọn|lấy|xếp|sắp xếp)(?:\s+ngẫu nhiên)?(?:\s+ra)?\s*\$?(\d+)\$?/i);
        const k = kM ? parseInt(kM[1], 10) : NaN;
        const n = arrCells.length;
        if (Number.isFinite(k) && k >= 1 && k <= n) {
          const isOrdered = /thứ tự|sắp xếp|xếp\s+\$?\d+|vị trí|chức vụ/i.test(low);
          const ans = isOrdered ? permBig(n, k) : combBig(n, k);
          return makeNumericPlan(ans.toString(), [`Danh sách bảng có ${n} mục, chọn ${k} ⇒ ${isOrdered ? 'A' : 'C'}(${n}, ${k}) = ${ans}`]);
        }
      }
    }

    // 1d. 2-input `Tìm n và k` for A_n^k / C_n^k (works on Quizzes, Unit Tests, AND permutations_1!)
    if ((info?.inputCount || 0) === 2 && /tìm\s*\$?n\$?\s*và\s*\$?k\$?|\\text\{[AC]\}\^k_n|[AC]\^k_n|[AC]_n\^k/i.test(stem)) {
      // Pick the actual selection pool `n` (ignoring outer population like "trường đại học 1200 sinh viên có hội sinh viên gồm 40 thành viên"!)
      const poolMatches = Array.from(norm.matchAll(/(?:gồm|có|trong số|từ)\s*\$?(\d+)\$?\s*(?:thành viên|người|học sinh|bạn|cầu thủ|vận động viên|ứng viên|thí sinh|món|cuốn|quyển|quả|viên|loại|chiếc|cái|phần tử|số|chữ cái|đội|nhóm|nhân viên)/gi))
        .map((m) => parseInt(m[1], 10))
        .filter((v) => v >= 2);
      const posM = norm.match(/tổng số\s*\$?(\d+)\$?\s*(?:chức vụ|vị trí|giải|chỗ|ghế|người|món|loại|chữ số|ký tự)/i) ||
        norm.match(/(?:chọn|bầu|xếp|sắp xếp|lấy)(?:\s+ra)?\s*\$?(\d+)\$?\s*(?:chức vụ|vị trí|giải|thành viên|người|học sinh|món|cuốn|quyển|chữ số|ký tự)/i);
      const allSmall = Array.from(norm.replace(/\blớp\s*\d+[A-Z]\d*\b/gi, ' ').matchAll(/\$?(\d+)\$?/g))
        .map((m) => parseInt(m[1], 10))
        .filter((v) => v >= 2 && v <= 500);
      let nVal = poolMatches.length > 0 ? poolMatches[poolMatches.length - 1] : (allSmall.length >= 2 ? Math.max(...allSmall) : NaN);
      let kVal = posM ? parseInt(posM[1], 10) : (allSmall.length >= 2 ? Math.min(...allSmall) : NaN);
      if (Number.isFinite(nVal) && Number.isFinite(kVal) && kVal > nVal && poolMatches.length >= 1) {
        nVal = Math.max(...poolMatches);
      }
      if (Number.isFinite(nVal) && Number.isFinite(kVal) && kVal >= 1 && kVal <= nVal) {
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [String(nVal), String(kVal)],
          steps: [`Xác định tập chọn n = ${nVal}, số vị trí/phần tử chọn k = ${kVal}.`]
        };
      }
    }

    const isQuizOrTestComb = !slug || !TOAN_10_SLUGS.has(slug);

    // Extract clean integer counts from stem (strip class IDs like `10A` and enumerated digit lists `$1, 2, 3, ...$`)
    const vnNumWords = { một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10 };
    const cleanCombNorm = norm
      .replace(/\blớp\s*\d+[A-Z]\d*\b/gi, ' ')
      .replace(/\$?\d+(?:\s*[,;]\s*\d+){3,}\$?/g, (listStr) => {
        const cnt = listStr.split(/[,;]/).length;
        return `(${cnt} phần tử)`;
      });
    const rawNums = Array.from(cleanCombNorm.matchAll(/\$?(\d+)\$?/g)).map((m) => parseInt(m[1], 10)).filter((x) => x > 0 && x <= 1000);
    // Drop incidental "1" (e.g. "1 nhóm", "1 bộ", "1 quản lý") when there are >= 2 larger counts
    const nonOneNums = rawNums.filter((x) => x >= 2);
    const nums = nonOneNums.length >= 2 ? nonOneNums : rawNums;

    // 2. Fundamental Counting Principle: product of independent stage option counts (or repeated choices m^k)
    if (slug === 'fundamental-counting-principle' || (isQuizOrTestComb && !/sắp xếp|xếp\s+\$?\d+|chọn\s+\$?\d+|chọn ra|chọn ngẫu nhiên/i.test(low))) {
      const stageCounts = [];
      for (const m of cleanCombNorm.matchAll(/\$?(\d+)\$?\s*(?:loại|màu|kiểu|mẫu|cỡ|kích cỡ|món|vị|hương vị|chiếc|cái|lựa chọn|chủ đề|phương án|bộ|đôi|con đường|tuyến|đường|cửa|cổng|chuyến|quyển|cuốn|bút|hoa|bánh|đồ uống|nước|mặt|người|học sinh|bạn|cách)/gi)) {
        const v = parseInt(m[1], 10);
        if (v >= 2) stageCounts.push(v);
      }
      if (stageCounts.length >= 2) {
        const prod = stageCounts.reduce((a, b) => a * b, 1);
        return makeNumericPlan(String(prod), [`Quy tắc nhân: ${stageCounts.join(' × ')} = ${prod}`]);
      }
    }

    // 2b. Two-group independent combinations: "có n1 nam và n2 nữ ... chọn k1 nam và k2 nữ" -> C(n1, k1) * C(n2, k2)
    const twoGrpBodyM = cleanCombNorm.match(/\$?(\d+)\$?\s+([a-zA-ZÀ-ỹ\s]{2,20}?)\s+và\s+\$?(\d+)\$?\s+([a-zA-ZÀ-ỹ\s]{2,20}?)[.,;\n]/i);
    const twoGrpAskM = (cleanCombNorm.split(/Hỏi|chọn|lấy/i).slice(-1)[0] || '').match(/\$?(\d+)\$?\s+([a-zA-ZÀ-ỹ\s]{2,20}?)\s+và\s+\$?(\d+)\$?\s+([a-zA-ZÀ-ỹ\s]{2,20})/i);
    if (twoGrpBodyM && twoGrpAskM && /chọn|lấy|lập/i.test(low)) {
      const n1 = parseInt(twoGrpBodyM[1], 10), n2 = parseInt(twoGrpBodyM[3], 10);
      const k1 = parseInt(twoGrpAskM[1], 10), k2 = parseInt(twoGrpAskM[3], 10);
      if (k1 <= n1 && k2 <= n2 && n1 >= 2 && n2 >= 2) {
        const ans = combBig(n1, k1) * combBig(n2, k2);
        return makeNumericPlan(ans.toString(), [`Tổ hợp 2 nhóm: C(${n1},${k1}) · C(${n2},${k2}) = ${ans}`]);
      }
    }

    // 3. Permutations (`permutations_1`): n! or A(n, k) (supports 1-input OR 2-input `n = ..., k = ...`, circular `(n-1)!`)
    if (slug === 'permutations_1') {
      const leadWordM = stem.match(/^(Hai|Ba|Bốn|Năm|Sáu|Bảy|Tám|Chín|Mười)\s+/i);
      const allN = leadWordM ? [vnNumWords[leadWordM[1].toLowerCase()], ...nums] : nums;
      const uniqueN = Array.from(new Set(allN));
      const n = Math.max(...allN, 0);
      const k = uniqueN.length >= 2 ? Math.min(...allN) : n;
      if (n >= 1 && k >= 1 && k <= n) {
        if ((info?.inputCount || 0) === 2) {
          return { ok: true, action: 'multi_widget', inputs: [String(n), String(k)], steps: [`n = ${n}, k = ${k}`] };
        }
        const ans = /bàn tròn|vòng tròn/i.test(low) && k === n ? factorialBig(n - 1) : permBig(n, k);
        return makeNumericPlan(ans.toString(), [`Chỉnh hợp/Hoán vị A(${n}, ${k}) = ${ans}`]);
      }
    }

    // 4. Combinations (`combinations_1`): C(n, k)
    if (slug === 'combinations_1') {
      if (nums.length >= 2) {
        const n = Math.max(nums[0], nums[1]);
        const k = Math.min(nums[0], nums[1]);
        const ans = combBig(n, k);
        return makeNumericPlan(ans.toString(), [`Tổ hợp C(${n}, ${k}) = ${ans}`]);
      }
    }

    // 5. Mixed permutations & combinations (`permutations_and_combinations_2` or Quiz/Test/slug-free combinatorics)
    if ((slug === 'permutations_and_combinations_2' || isQuizOrTestComb) && nums.length >= 1) {
      const isExplicitOrdered = /sắp xếp|xếp\s+\$?\d+|thứ tự|vị trí|chức vụ|giải nhất|mật mã|chữ số khác nhau|đứng hàng|hàng ngang|bàn tròn|vòng tròn/i.test(low);
      const isComb = !isExplicitOrdered && (/chọn(?: ngẫu nhiên)?(?: ra)?|lấy|rút|tập hợp|nhóm|đội gồm|ủy ban|tổ hợp|công nhân|câu hỏi/i.test(low));
      const n = Math.max(...nums);
      const k = nums.length >= 2 ? Math.min(...nums) : n;
      if (n >= 1 && k >= 1 && k <= n) {
        const ans = (!isComb && /bàn tròn|vòng tròn/i.test(low) && k === n)
          ? factorialBig(n - 1)
          : (isComb ? combBig(n, k) : permBig(n, k));
        return makeNumericPlan(ans.toString(), [`${isComb ? 'Tổ hợp C' : 'Chỉnh hợp A'}(${n}, ${k}) = ${ans}`]);
      }
    }

    return null;
  }

  // =========================================================================
  // 11. CHAPTER 9: Tính xác suất theo định nghĩa cổ điển (4 exercises)
  // =========================================================================
  function solveProbabilityCh9(info, slug) {
    const stem = getStemText(info).replace(/\[\[☃[^\]]*\]\]/g, '');
    const low = stem.toLowerCase();
    const choices = info?.choices || [];
    const norm = normalizeLatexText(stem);

    // 0. Coin flips ("tung $n$ đồng xu cân đối ... ít nhất/nhiều nhất/đúng $k$ mặt ngửa/sấp")
    const coinM = norm.match(/tung\s*\$?(\d+)\$?\s*đồng xu/i);
    if (coinM) {
      const n = parseInt(coinM[1], 10);
      const condM = norm.match(/(ít nhất|nhiều nhất|tối thiểu|tối đa|đúng|chính xác|lớn hơn|nhỏ hơn)?\s*\$?(\d+)\$?\s*mặt\s*(?:ngửa|sấp)/i);
      if (n >= 1 && n <= 20 && condM) {
        const phrase = (condM[1] || 'đúng').toLowerCase();
        const k = parseInt(condM[2], 10);
        let fav = 0;
        const total = Math.pow(2, n);
        for (let j = 0; j <= n; j++) {
          const c = Number(combBig(n, j));
          if (/ít nhất|tối thiểu/.test(phrase) && j >= k) fav += c;
          else if (/nhiều nhất|tối đa/.test(phrase) && j <= k) fav += c;
          else if (/lớn hơn/.test(phrase) && j > k) fav += c;
          else if (/nhỏ hơn/.test(phrase) && j < k) fav += c;
          else if (/đúng|chính xác/.test(phrase) && j === k) fav += c;
        }
        if (fav > 0 && fav <= total) {
          const ans = fracStr(fav, total);
          return makeNumericPlan(ans, [`Tung ${n} đồng xu (2^${n}=${total} TH): thuận lợi = ${fav} ⇒ P = ${ans}`]);
        }
      }
    }

    // 1. `compound-events`: 2 dice (sum, equal faces, product, both even/odd, at least one k)
    if (slug === 'compound-events' || (/\$?2\$?\s*(?:khối|con)?\s*xúc xắc|hai\s*(?:khối|con)?\s*xúc xắc/i.test(norm))) {
      if (/xúc xắc/.test(low)) {
        const targetM = norm.match(/tổng(?:\s+số chấm)?\s*(lớn hơn hoặc bằng|nhỏ hơn hoặc bằng|lớn hơn|nhỏ hơn|bằng|ít nhất|nhiều nhất|tối thiểu|tối đa)\s*\$?(\d+)\$?/i);
        if (targetM) {
          const phrase = targetM[1].toLowerCase();
          const k = parseInt(targetM[2], 10);
          let fav = 0;
          for (let d1 = 1; d1 <= 6; d1++) {
            for (let d2 = 1; d2 <= 6; d2++) {
              const s = d1 + d2;
              if (/lớn hơn hoặc bằng|ít nhất|tối thiểu/.test(phrase) && s >= k) fav++;
              else if (/nhỏ hơn hoặc bằng|nhiều nhất|tối đa/.test(phrase) && s <= k) fav++;
              else if (/lớn hơn/.test(phrase) && s > k) fav++;
              else if (/nhỏ hơn/.test(phrase) && s < k) fav++;
              else if (/bằng/.test(phrase) && s === k) fav++;
            }
          }
          const ans = fracStr(fav, 36);
          return makeNumericPlan(ans, [`2 xúc xắc (n(Ω)=36): có ${fav} kết quả thuận lợi ⇒ P = ${fav}/36 = ${ans}`]);
        }
        if (/giống nhau|bằng nhau|cùng số chấm/i.test(low)) {
          return makeNumericPlan('1/6', [`2 xúc xắc có 6 cặp giống nhau ⇒ P = 6/36 = 1/6`]);
        }
        if (/cả hai.*(?:chẵn|lẻ)/i.test(low)) {
          return makeNumericPlan('1/4', [`2 xúc xắc đều chẵn/lẻ: 3×3 = 9 TH ⇒ P = 9/36 = 1/4`]);
        }
        const atLeastFaceM = norm.match(/ít nhất\s*(?:một|1)\s*(?:con|mặt|lần)[^?\n]*?\$?([1-6])\$?/i);
        if (atLeastFaceM) {
          return makeNumericPlan('11/36', [`2 xúc xắc có ít nhất 1 mặt ${atLeastFaceM[1]}: 36 - 25 = 11 TH ⇒ P = 11/36`]);
        }
      }
    }

    // 1b. Single 6-sided die (`probability_1`: "gieo 1 con xúc xắc 6 mặt")
    if (/xúc xắc/i.test(low) && !/\$?2\$?\s*(?:khối|con)?\s*xúc xắc|hai\s*(?:khối|con)?\s*xúc xắc/i.test(norm)) {
      const faces = [1, 2, 3, 4, 5, 6];
      const qTail = (norm.split(/xác suất|P\(/i).pop() || norm).toLowerCase();
      let fav = [];
      if (/chẵn/.test(qTail)) fav = faces.filter((f) => f % 2 === 0);
      else if (/lẻ/.test(qTail)) fav = faces.filter((f) => f % 2 === 1);
      else if (/nguyên tố/.test(qTail)) fav = [2, 3, 5];
      else {
        const divM = qTail.match(/chia hết cho\s*\$?(\d+)\$?/);
        const cmpM = qTail.match(/(lớn hơn hoặc bằng|nhỏ hơn hoặc bằng|lớn hơn|nhỏ hơn|khác|không phải|bằng|mặt)\s*\$?([1-6])\$?/);
        if (divM) fav = faces.filter((f) => f % parseInt(divM[1], 10) === 0);
        else if (cmpM) {
          const k = parseInt(cmpM[2], 10), p = cmpM[1];
          if (/lớn hơn hoặc bằng/.test(p)) fav = faces.filter((f) => f >= k);
          else if (/nhỏ hơn hoặc bằng/.test(p)) fav = faces.filter((f) => f <= k);
          else if (/lớn hơn/.test(p)) fav = faces.filter((f) => f > k);
          else if (/nhỏ hơn/.test(p)) fav = faces.filter((f) => f < k);
          else if (/khác|không phải/.test(p)) fav = faces.filter((f) => f !== k);
          else fav = faces.filter((f) => f === k);
        }
      }
      if (fav.length > 0 && fav.length < 6) {
        const ans = fracStr(fav.length, 6);
        return makeNumericPlan(ans, [`1 xúc xắc 6 mặt: thuận lợi {${fav.join(',')}} ⇒ P = ${fav.length}/6 = ${ans}`]);
      }
    }

    // 1c. Standard 52-card deck (`bộ bài 52 lá`)
    if (/52\s*lá|bộ bài tây/i.test(low)) {
      const qTail = (norm.split(/xác suất|P\(/i).pop() || norm).toLowerCase();
      let fav = 0;
      if (/màu đỏ|màu đen|cơ hoặc rô|bích hoặc chuồn/i.test(qTail)) fav = 26;
      else if (/chất\s*(?:cơ|rô|chuồn|bích|tép|nhép)|lá\s*(?:cơ|rô|chuồn|bích|tép|nhép)/i.test(qTail)) fav = 13;
      else if (/hình người|j,\s*q,\s*k/i.test(qTail)) fav = 12;
      else if (/(?<![a-zA-ZÀ-ỹ])(?:át|ách|a|k|q|j|[2-9]|10)(?![a-zA-ZÀ-ỹ])/i.test(qTail)) fav = 4;
      if (fav > 0) {
        const ans = fracStr(fav, 52);
        return makeNumericPlan(ans, [`Bộ bài 52 lá: thuận lợi = ${fav} ⇒ P = ${fav}/52 = ${ans}`]);
      }
    }

    // 2. `probability_with_perm_comb`: radio choices with A_n^k / C_n^k (handles `\text{C} _{12}^{2}`)
    if (slug === 'probability_with_perm_comb' || (choices.length >= 2 && choices.some((c) => /(?:\\text\{)?[AC]\}?\s*_\s*\{?\d/i.test(c.content || c.latex || '')))) {
      // Case A: Guessing a k-digit passcode from d digits (0-9 => 10) without repetition -> 1 / A_10^k
      const codeM = norm.match(/(?:mật mã|mật khẩu|mã số)[^.\n]*?\$?(\d+)\$?\s*(?:số|chữ số|ký tự|kí tự)/i);
      if (codeM && /không có.*lặp lại|khác nhau/i.test(low)) {
        const k = parseInt(codeM[1], 10);
        const pool = /0\s*[—–-]\s*9/.test(stem) ? 10 : /1\s*[—–-]\s*9/.test(stem) ? 9 : 10;
        const targetProb = 1 / Number(permBig(pool, k));
        const hit = choices.findIndex((c) => {
          const v = evalNumericExpr(c.content || c.latex || c.text || '');
          return Number.isFinite(v) && Math.abs(v - targetProb) < targetProb * 1e-5;
        });
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Số mật mã = A(${pool},${k}) ⇒ P = 1/A(${pool},${k}).`]);
      }
      // Case B: Named group or exact subset chosen from n items -> 1 / C(n, k) or 1 / A(n, k), OR matching n distinct items to n spots -> 1 / A(n, n)
      const nums = Array.from(norm.matchAll(/\$?(\d+)\$?/g)).map((m) => parseInt(m[1], 10)).filter((x) => x > 0 && x <= 100);
      if (nums.length >= 1 && /đoán|chính xác|xác định đúng|được chọn|cùng được|trúng/i.test(low)) {
        const n = nums.length >= 2 ? Math.max(...nums) : nums[0];
        const k = nums.length >= 2 ? Math.min(...nums) : nums[0];
        const isOrdered = nums.length === 1 || /thứ tự|mật mã|xếp|vị trí|hàng|chức vụ|mỗi cốc|từng loại|đoán ngẫu nhiên/i.test(low);
        const targetP = 1 / Number(isOrdered ? permBig(n, k) : combBig(n, k));
        const hit = choices.findIndex((c) => {
          const v = evalNumericExpr(c.content || c.latex || c.text || '');
          return Number.isFinite(v) && Math.abs(v - targetP) < targetP * 1e-5;
        });
        if (hit !== -1) return makeRadioPlan(hit, choices, [`Xác suất cổ điển dùng ${isOrdered ? 'chỉnh hợp' : 'tổ hợp'} → đáp án ${String.fromCharCode(65 + hit)}.`]);
      }
    }

    // 3. `probability_1`: Simple classical probability from table or word problem (BOTH `P(...)` AND plain Vietnamese prose!)
    if (slug === 'probability_1' || /\\text\{P\(|P\(chọn|xác suất/i.test(stem)) {
      const tbl = extractMarkdownTable(stem);
      const askM = stem.match(/P\(([^)]+)\)/i) || stem.match(/xác suất\s*(?:để\s*)?(?:chọn|lấy|rút|bốc|nhận)(?:\s+được)?\s+([^?.!\n]{2,45})/i);
      if (tbl && askM) {
        const isNeg = /không phải|không chọn|không lấy|không có/i.test(askM[1]);
        const targetKw = askM[1].replace(/\\text\{|\}/g, '').replace(/chọn|lấy|rút|bốc|được|một|quả|chiếc|cái|viên|không phải|không chọn/gi, '').trim().toLowerCase();
        let total = 0, fav = 0;
        for (let r = 1; r < tbl.length; r++) {
          const label = tbl[r][0].toLowerCase();
          const cnt = parseMathNumber(tbl[r][tbl[r].length - 1]);
          if (!Number.isFinite(cnt) || cnt < 0) continue;
          if (/tổng|total/i.test(label)) continue;
          total += cnt;
          if (targetKw && (label.includes(targetKw) || targetKw.includes(label))) fav += cnt;
        }
        const finalFav = isNeg ? total - fav : fav;
        if (total > 0 && fav > 0) {
          const ans = fracStr(finalFav, total);
          return makeNumericPlan(ans, [`P = ${finalFav}/${total} = ${ans}`]);
        }
      }
      // Prose counts: e.g. "có 4 xe cỡ nhỏ, 5 xe sedan và 3 xe SUV. Tính P(chọn xe cỡ nhỏ)" OR "Tính xác suất lấy được bi đỏ"
      if (askM) {
        const beforeQ = norm.split(/(?:Lấy|Chọn|Rút|Bốc)\s+ngẫu nhiên|Tính\s*\$?P\(|Tính\s*xác suất|Hỏi\s*xác suất/i)[0] || norm;
        const segments = beforeQ.split(/,|;|\.(?:\s|$)|\s+và\s+/i);
        const items = [];
        for (const rawSeg of segments) {
          const seg = rawSeg.trim();
          const m = seg.match(/\$?(\d+)\$?\s+([a-zA-ZÀ-ỹ][a-zA-ZÀ-ỹ\s]{1,32})$/i);
          if (!m) continue;
          const cnt = parseInt(m[1], 10);
          const lbl = m[2].trim().toLowerCase();
          if (cnt > 0 && cnt < 500 && lbl.length >= 2) items.push({ cnt, lbl });
        }
        if (items.length >= 2) {
          const isNeg = /không phải|không chọn|không lấy/i.test(askM[1]);
          const targetKw = askM[1].replace(/\\text\{|\}/g, '').replace(/chọn|lấy|rút|bốc|được|một|viên|quả|chiếc|cái|không phải|không chọn/gi, '').trim().toLowerCase();
          const total = items.reduce((s, x) => s + x.cnt, 0);
          const matched = items.filter((x) => targetKw && (x.lbl.includes(targetKw) || targetKw.includes(x.lbl))).reduce((s, x) => s + x.cnt, 0);
          const fav = isNeg ? total - matched : matched;
          if (total > 0 && matched > 0) {
            const ans = fracStr(fav, total);
            return makeNumericPlan(ans, [`P = ${fav}/${total} = ${ans}`]);
          }
        }
      }
    }

    // 4. `sample-spaces-for-compound-events`: 2 choices ("Bảng A"/"Bảng B" or "Sơ đồ A"/"Sơ đồ B")
    if ((slug === 'sample-spaces-for-compound-events' || /liệt kê tất cả|không gian mẫu/i.test(low)) && choices.length >= 2) {
      // Count expected combinations from prompt lists; verify table (in choices OR labeled in stem) OR Graphie sample-space diagram
      const stageCounts = Array.from(norm.matchAll(/\$?(\d+)\$?\s*(?:loại|màu|kiểu|mẫu|món|vị|con|đồng|chữ|số|lựa chọn|chủng tộc|vũ khí|nhân vật|món đồ|hương vị|phần|nhóm|cách)/gi)).map((m) => parseInt(m[1], 10));
      let expectedTotal = stageCounts.length >= 2 ? stageCounts.reduce((a, b) => a * b, 1) : 0;
      if (!expectedTotal && stageCounts.length === 1 && /đến.*(?:quay lại|trở về|về)|trở về|hai lần|2 lần/i.test(low)) {
        expectedTotal = stageCounts[0] * stageCounts[0];
      }
      const stemTables = {};
      for (const m of stem.matchAll(/(?:\*\*)?(?:Bảng|bảng|Sơ đồ|sơ đồ)\s*([A-Z])\s*:?(?:\*\*)?([\s\S]*?)(?=(?:\*\*)?(?:Bảng|bảng|Sơ đồ|sơ đồ)\s*[A-Z]\s*:|$)/g)) {
        const tbl = extractMarkdownTable(m[2]);
        if (tbl && tbl.length >= 2) stemTables[m[1]] = tbl;
      }
      const hits = [];
      const diagScores = [];
      choices.forEach((ch, idx) => {
        const cTxt = (ch.content || ch.text || '').trim();
        const lblM = cTxt.match(/(?:Bảng|Sơ đồ)\s*([A-Z])\b/i);
        const tbl = extractMarkdownTable(cTxt) || (lblM ? stemTables[lblM[1].toUpperCase()] : null);
        if (tbl && tbl.length >= 4) {
          const dataRows = tbl.slice(1).map((r) => r.map((x) => x.trim().toLowerCase()).join('|'));
          const uniqueRows = new Set(dataRows);
          if (uniqueRows.size === dataRows.length && (!expectedTotal || uniqueRows.size === expectedTotal)) hits.push(idx);
          return;
        }
        const diagVg = info?.vectorGraphs?.[idx] || ch.vectorGraph;
        if (diagVg?.rawLabels?.length && expectedTotal > 0) {
          // Grid sample space diagram: cells inside grid (`x >= 0 && y < 0`) have normalized unordered outcome pairs
          const cellLabels = diagVg.rawLabels.filter((rl) => /\\\\/.test(rl.content) && rl.x >= 0 && rl.y < 0);
          const uniquePairs = new Set(
            cellLabels.map((rl) =>
              rl.content.replace(/\\text\{|\}|\$/g, '').split(/\\\\/).map((s) => s.trim().toLowerCase()).sort().join('|')
            )
          );
          if (uniquePairs.size === expectedTotal) {
            hits.push(idx);
            const headerTokens = Array.from(new Set(
              diagVg.rawLabels
                .filter((rl) => !/\\\\/.test(rl.content))
                .map((rl) => rl.content.replace(/\\text\{|\}|\$/g, '').trim().toLowerCase())
                .filter((t) => t.length >= 2)
            ));
            const stemLow = stem.toLowerCase();
            const matchCount = headerTokens.filter((t) => stemLow.includes(t)).length;
            const mismatchCount = headerTokens.length - matchCount;
            diagScores.push({ idx, score: matchCount * 10 - mismatchCount * 15, headerCount: headerTokens.length });
          }
        }
      });
      if (diagScores.length >= 2) {
        diagScores.sort((a, b) => b.score - a.score);
        if (diagScores[0].score > diagScores[1].score) {
          return makeRadioPlan(diagScores[0].idx, choices, [`Sơ đồ khớp đúng các thành phần và tổng ${expectedTotal} kết quả trong đề.`]);
        }
      }
      if (hits.length > 0 && (info.multipleSelect || hits.length < choices.length)) {
        return info.multipleSelect
          ? makeMultiRadioPlan(hits, choices, [`Chọn sơ đồ/bảng liệt kê đầy đủ ${expectedTotal || ''} kết quả không trùng lặp.`])
          : makeRadioPlan(hits[0], choices, [`Sơ đồ/Bảng đúng không gian mẫu.`]);
      }
    }

    return null;
  }

  // =========================================================================
  // 12. Master Dispatcher: Exact Slug Routing + Slug-Free Quiz/Test/Challenge Routing
  // =========================================================================
  const TOAN_10_SLUGS = new Set([
    // Ch1 (8)
    'intervals-as-subsets-of-r', 'subsets', 'intersection-of-sets', 'union-of-sets',
    'difference-of-sets', 'basic_set_notation', 'operations-on-sets-intermediate',
    'practical-problems-on-union-and-intersection-of-sets-basic',
    // Ch2 (9)
    'checking-solutions-to-two-var-inequalities', 'graphing_inequalities_2', 'graphing_inequalities',
    'graphically-check-solutions-to-inequalities', 'modeling-constraints',
    'checking-solutions-to-systems-of-inequalities', 'graphing_systems_of_inequalities_2',
    'graphing_systems_of_inequalities', 'modeling-systems-of-linear-inequalities',
    // Ch3 (5)
    'relate-ratios-in-right-triangles', 'law_of_cosines', 'law_of_sines',
    'finding-area-of-triangle-using-heron-s-formula', 'law-of-sines-and-cosines-word-problems',
    // Ch4 (11)
    'equivalent-vectors', 'vector-addition-graphical-method', 'vector-addition-graphical',
    'components_of_vectors', 'unit-vector', 'magnitude-of-vectors', 'adding_vectors',
    'graphically-adding-and-subtracting-vectors', 'scaling_vectors',
    'combined-vector-operations', 'understanding-scalar-multiplication',
    // Ch5 (13)
    'mean_median_and_mode', 'calculating-the-mean', 'calculating-the-mean-from-various-data-displays',
    'find-a-missing-value-given-the-mean', 'calculating-the-median',
    'calculating-the-median-from-data-displays', 'mean-median-displays',
    'effects-of-shifting-adding-removing-data-point', 'median-and-range-puzzlers',
    'calculating-the-interquartile-range--iqr-', 'variance',
    'standard_deviation_of_a_population', 'visual-standard-deviation',
    // Ch6 (22)
    'recog-func-2', 'domain-of-algebraic-functions', 'values-in-domain', 'interpreting-domain',
    'domain_and_range_0.5', 'evaluate-functions', 'evaluate-functions-from-their-graph',
    'functions_2', 'functions_matching_inputs_outputs', 'match-inputs-to-outputs-from-a-graph',
    'increasing-decreasing-intervals-of-functions', 'function-notation-in-context',
    'graphing_parabolas_0.5', 'graphing_parabolas_2', 'parabolas-intro',
    'rewriting-expressions-to-reveal-information', 'identifying-and-using-quadratic-forms',
    'interpreting-parabolas', 'interpret-quadratic-graph', 'key-features-quadratics',
    'solve-square-root-equations-basic', 'solve-square-root-equations-advanced',
    // Ch7 (9)
    'graph-from-standard-form-equation', 'converting_between_slope_intercept_and_standard_form',
    'write-the-equation-of-a-circle', 'find-the-features-of-a-circle-from-its-graph',
    'equation_of_a_circle_1', 'equation_of_a_circle_2',
    'graph-a-circle-according-to-its-features', 'graphing_circles', 'graphing_circles_2',
    // Ch8 (5)
    'fundamental-counting-principle', 'permutations_1', 'combinations_1',
    'permutations_and_combinations_2', 'binomial-theorem-8-2',
    // Ch9 (4)
    'sample-spaces-for-compound-events', 'probability_1', 'compound-events', 'probability_with_perm_comb',
    // Ch10 (1)
    'binomial-theorem'
  ]);

  function isToan10Slug(slug) {
    const s = String(slug || '').trim();
    return TOAN_10_SLUGS.has(s) || /^xcb21687ae903a43d:/i.test(s);
  }

  function solveToan10Question(info, slug = '') {
    if (!info) return null;
    const s = String(slug || '').trim();

    // 1. Exact slug dispatch (always falls through to Section 2 when handler returns non-ok)
    let slugRes = null;
    switch (s) {
      // Ch1
      case 'intervals-as-subsets-of-r': slugRes = solveIntervalsAsSubsets(info); break;
      case 'subsets':
      case 'intersection-of-sets':
      case 'union-of-sets':
      case 'difference-of-sets':
      case 'basic_set_notation':
      case 'operations-on-sets-intermediate':
        slugRes = solveSetOperationGeneric(info); break;
      case 'practical-problems-on-union-and-intersection-of-sets-basic':
        slugRes = solveInclusionExclusion(info); break;

      // Ch2
      case 'checking-solutions-to-two-var-inequalities':
      case 'checking-solutions-to-systems-of-inequalities':
        slugRes = solveCheckTwoVarInequality(info); break;
      case 'graphing_inequalities_2':
      case 'graphing_systems_of_inequalities_2':
        slugRes = solveGraphingInequalitiesChoice(info); break;
      case 'graphing_inequalities':
        slugRes = solveInequalityConditionOneVar(info) || solveGraphicallyCheckInequality(info); break;
      case 'graphically-check-solutions-to-inequalities':
      case 'graphing_systems_of_inequalities':
        slugRes = solveGraphicallyCheckInequality(info); break;
      case 'modeling-constraints':
      case 'modeling-systems-of-linear-inequalities':
        slugRes = solveModelingConstraints(info); break;

      // Ch3
      case 'relate-ratios-in-right-triangles':
        slugRes = solveRelateRatiosRightTriangle(info); break;
      case 'law_of_cosines':
      case 'law_of_sines':
      case 'law-of-sines-and-cosines-word-problems':
        slugRes = solveLawOfCosinesOrSines(info); break;
      case 'finding-area-of-triangle-using-heron-s-formula':
        slugRes = solveHeronArea(info); break;

      // Ch4
      case 'equivalent-vectors':
        slugRes = solveEquivalentVectors(info); break;
      case 'vector-addition-graphical-method':
      case 'vector-addition-graphical':
        slugRes = solveVectorAdditionGraphical(info); break;
      case 'components_of_vectors':
      case 'unit-vector':
      case 'magnitude-of-vectors':
      case 'adding_vectors':
      case 'graphically-adding-and-subtracting-vectors':
      case 'scaling_vectors':
      case 'combined-vector-operations':
      case 'understanding-scalar-multiplication':
        slugRes = solveVectorAlgebra(info, s) || solveVectorAdditionGraphical(info); break;

      // Ch5
      case 'mean_median_and_mode':
      case 'calculating-the-mean':
      case 'calculating-the-mean-from-various-data-displays':
      case 'find-a-missing-value-given-the-mean':
      case 'calculating-the-median':
      case 'calculating-the-median-from-data-displays':
      case 'mean-median-displays':
      case 'effects-of-shifting-adding-removing-data-point':
      case 'median-and-range-puzzlers':
      case 'calculating-the-interquartile-range--iqr-':
      case 'variance':
      case 'standard_deviation_of_a_population':
      case 'visual-standard-deviation':
        slugRes = solveStatsCh5(info, s); break;

      // Ch6
      case 'recog-func-2':
      case 'domain-of-algebraic-functions':
      case 'values-in-domain':
      case 'interpreting-domain':
      case 'domain_and_range_0.5':
      case 'evaluate-functions':
      case 'evaluate-functions-from-their-graph':
      case 'functions_2':
      case 'functions_matching_inputs_outputs':
      case 'match-inputs-to-outputs-from-a-graph':
      case 'increasing-decreasing-intervals-of-functions':
      case 'function-notation-in-context':
      case 'graphing_parabolas_0.5':
      case 'graphing_parabolas_2':
      case 'parabolas-intro':
      case 'rewriting-expressions-to-reveal-information':
      case 'identifying-and-using-quadratic-forms':
      case 'interpreting-parabolas':
      case 'interpret-quadratic-graph':
      case 'key-features-quadratics':
      case 'solve-square-root-equations-basic':
      case 'solve-square-root-equations-advanced':
        slugRes = solveFunctionsCh6(info, s); break;

      // Ch7
      case 'graph-from-standard-form-equation':
      case 'converting_between_slope_intercept_and_standard_form':
      case 'write-the-equation-of-a-circle':
      case 'find-the-features-of-a-circle-from-its-graph':
      case 'equation_of_a_circle_1':
      case 'equation_of_a_circle_2':
      case 'graph-a-circle-according-to-its-features':
      case 'graphing_circles':
      case 'graphing_circles_2':
        slugRes = solveCoordinateGeomCh7(info, s); break;

      // Ch8 & Ch10
      case 'fundamental-counting-principle':
      case 'permutations_1':
      case 'combinations_1':
      case 'permutations_and_combinations_2':
      case 'binomial-theorem-8-2':
      case 'binomial-theorem':
        slugRes = solveCombinatoricsCh8(info, s); break;

      // Ch9
      case 'sample-spaces-for-compound-events':
      case 'probability_1':
      case 'compound-events':
      case 'probability_with_perm_comb':
        slugRes = solveProbabilityCh9(info, s); break;
      default:
        break;
    }
    if (slugRes && slugRes.ok) return slugRes;

    // 2. Slug-free router for Grade 10 Quizzes (15), Unit Tests (9), and Course Challenge (1)!
    const stem = getStemText(info);
    const low = stem.toLowerCase();

    // Widget-specific high-confidence routes first
    if (info.categorizer) {
      const r = solveFunctionsCh6(info, 'values-in-domain');
      if (r && r.ok) return r;
    }
    if (info.matcher) {
      const r = solveVectorAlgebra(info, 'understanding-scalar-multiplication');
      if (r && r.ok) return r;
    }
    if (info.grapher?.availableTypes?.includes('polygon') && /\\vec|\\overrightarrow|vectơ|hình bình hành/i.test(stem)) {
      const r = solveVectorAlgebra(info, 'adding_vectors');
      if (r && r.ok) return r;
    }
    if (info.grapher?.availableTypes?.includes('circle')) {
      const r = solveCoordinateGeomCh7(info, 'graphing_circles');
      if (r && r.ok) return r;
    }
    if (info.grapher?.availableTypes?.includes('quadratic') || (info.widgetType === 'grapher' && /parabol|x\^2|\(x[^)]*\)\s*\(x/.test(stem))) {
      const r = solveFunctionsCh6(info, 'graphing_parabolas_0.5');
      if (r && r.ok) return r;
    }
    if (info.grapher?.availableTypes?.includes('point') && /parabol|cao nhất|cực đại|cực tiểu|thấp nhất|chạm đất|mặt đất|ban đầu/i.test(low)) {
      const r = solveFunctionsCh6(info, 'interpreting-parabolas');
      if (r && r.ok) return r;
    }
    if (info.grapher?.availableTypes?.includes('linear') || (info.widgetType === 'grapher' && !info.grapher?.availableTypes?.includes('point') && !info.grapher?.availableTypes?.includes('polygon'))) {
      const r = solveCoordinateGeomCh7(info, 'graph-from-standard-form-equation') || solveFunctionsCh6(info, 'parabolas-intro');
      if (r && r.ok) return r;
    }

    // Content-signature slug-free cascade
    const orderedDetectors = [
      () => (info.sorter ? solveStatsCh5(info, (info.sorter.cardAlts?.some((a) => /dot plot/i.test(a)) || info.sorter.cardVectorGraphs?.some((g) => g?.closedCircles?.length >= 2)) ? 'visual-standard-deviation' : 'calculating-the-median') : null),
      () => (info.radioGroups?.length >= 2 ? (solveFunctionsCh6(info, 'interpreting-domain') || solveCoordinateGeomCh7(info, 'find-the-features-of-a-circle-from-its-graph')) : null),
      () => (/đường tròn|tâm(?:\s+của)?\s+đường tròn|tâm.*bán kính|x\^2\s*\+\s*y\^2|\(\s*x\s*[+-][^)]+\)\s*\^\s*\{?2\}?\s*\+\s*\(\s*y/i.test(low) ? solveCoordinateGeomCh7(info, '') : null),
      () => (/nhị thức|khai triển|tìm hệ số của|số hạng không chứa|số hạng tự do/i.test(low) ? solveBinomialTheorem(info, /tìm hệ số|không chứa|tự do/.test(low) ? 'binomial-theorem-8-2' : 'binomial-theorem') : null),
      () => (/\\vec|\\overrightarrow|vectơ/i.test(stem) ? (solveEquivalentVectors(info) || solveVectorAdditionGraphical(info) || solveVectorAlgebra(info, '')) : null),
      () => (/\\cap|\\cup|\\subset|\\setminus|\\in\b|\\notin\b|\\R|\\text\s*[QZNR]|\\mathbb\{[A-Z]\}|tập(?:\s+hợp)?\s+con|tập hợp\s*\$?[A-Z]|tập rỗng|không giao nhau|hiệu của\s+\$?[A-Z]|tìm\s*\(?[A-Z]\s*[-\\]/i.test(stem + ' ' + (info.choices || []).map((c) => c.content || c.latex || '').join(' ')) || (info.vectorGraph || info.vectorGraphs?.[0] || info.graphieData)?.vennSetDiagram ? (solveIntervalsAsSubsets(info) || solveSetOperationGeneric(info) || solveInclusionExclusion(info)) : null),
      () => (/xét đoạn|xét khoảng|nửa khoảng|\{x\s*\||dưới dạng khoảng|đoạn hoặc nửa khoảng/i.test(low) ? solveIntervalsAsSubsets(info) : null),
      () => (/(?:cả\s+[^.!?\n]+\s+và|cả hai|ít nhất một trong hai|không (?:thích|chơi|tham gia|biết)[^?\n]*nào|chỉ (?:thích|chơi|biết|học))/i.test(low) && /\d/.test(stem) ? solveInclusionExclusion(info) : null),
      () => (/bất phương trình|bất đẳng thức|miền nghiệm/i.test(low) || ((info.vectorGraph || info.vectorGraphs?.[0] || info.graphieData)?.shadedPolygons?.length >= 2 && /điều kiện|tối đa|nhiều nhất|tối thiểu|ít nhất/i.test(low)) || (!/\{x\s*\|/i.test(stem) && extractAllInequalities(stem).length >= 1 && (info.choices?.length >= 2 || (info.inputCount || 0) >= 2)) ? (solveCheckTwoVarInequality(info) || solveGraphingInequalitiesChoice(info) || solveInequalityConditionOneVar(info) || solveGraphicallyCheckInequality(info) || solveModelingConstraints(info)) : null),
      () => (/tam giác vuông|chứng minh[\s\S]{0,60}(?:sin|cos|tan)/i.test(low) ? solveRelateRatiosRightTriangle(info) : null),
      () => (/diện tích.*tam giác|tam giác.*diện tích|heron/i.test(low) ? solveHeronArea(info) : null),
      () => (/\\triangle|góc\s*\$?\\widehat|bao nhiêu độ|\\circ|°|\\degree|định lý (?:sin|côsin)|khoảng cách giữa hai/i.test(stem) || ((info.vectorGraph || info.vectorGraphs?.[0] || info.graphieData)?.closedCircles?.length === 3 && /\?/.test(((info.vectorGraph || info.vectorGraphs?.[0] || info.graphieData)?.rawLabels || []).map((l) => l.content).join(' '))) ? solveLawOfCosinesOrSines(info) : null),
      () => (/\\sqrt\{[^}]*[a-zA-Z]/.test(stem) && (/giải phương trình|tìm.*giá trị.*(?:thỏa mãn|sao cho)|nghiệm/i.test(low) || (info.choices?.length >= 2 && /=/.test(stem))) ? solveFunctionsCh6(info, 'solve-square-root-equations-basic') : null),
      () => (/trung bình|trung vị|mốt|tứ phân vị|phương sai|độ lệch chuẩn|iqr|khoảng biến thiên/i.test(low) ? solveStatsCh5(info, '') : null),
      () => (/xác suất|xúc xắc|bộ bài|không gian mẫu|liệt kê tất cả|sơ đồ nào.*kết quả|P\(chọn|tung\s*\$?\d+\$?\s*đồng xu|(?:\\text\{)?[AC]\}?\s*_\s*\{?\d/i.test(stem + ' ' + (info.choices || []).map((c) => c.content || '').join(' ')) ? solveProbabilityCh9(info, '') : null),
      () => (/dạng chuẩn|hệ số góc/i.test(low) ? solveCoordinateGeomCh7(info, 'converting_between_slope_intercept_and_standard_form') : null),
      () => (/(?:hàm số|hàm\s+\$[a-zA-Z]\$|tập xác định|tập giá trị|parabol|đồng biến|nghịch biến|đáp xuống mặt đất|\b[fghkpqv]\s*\([^)]*\)|\b[a-z]\s*=\s*[^=\n]*[a-z])/i.test(low) || /parabola/i.test(getAllAlts(info).join(' ')) || /\[\[\s*☃[^\]]+\]\]\$?\s*\)\s*=/.test(stem) || ((info?.inputCount || 0) === 4 && /đỉnh|nghiệm|bằng 0/i.test(low)) ? solveFunctionsCh6(info, '') : null),
      () => (/bao nhiêu cách|bao nhiêu số|chữ cái trong từ|chia hết cho|chọn ngẫu nhiên|hoán vị|chỉnh hợp|tổ hợp|sắp xếp.*(?:hàng|vào)|tìm\s*\$?n\$?\s*và\s*\$?k\$?/i.test(low) ? solveCombinatoricsCh8(info, '') : null)
    ];

    for (const fn of orderedDetectors) {
      try {
        const res = fn();
        if (res && res.ok) return res;
      } catch (_) {}
    }
    return null;
  }

  const KAVSolverToan10 = {
    TOAN_10_SLUGS,
    isToan10Slug,
    solveToan10Question,
    // Expose key helpers for unit tests
    parseRealInterval,
    parseLinearInequality,
    parseQuadraticCoeffs,
    parseCircleEquation,
    simplifySqrt,
    evalNumericExpr,
    calcMean,
    calcMedian,
    calcMode,
    calcIQR,
    calcVariance,
    combBig,
    permBig
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVSolverToan10;
  }
  root.KAVSolverToan10 = KAVSolverToan10;
})(typeof globalThis !== 'undefined' ? globalThis : window);
