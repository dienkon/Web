/**
 * KAV Auto Study v9.0 - Complete Toán Lớp 11 (Việt Nam) Master Solver & Detailed Step-by-Step Engine
 * Covers ALL 103 exercises, 14 unit quizzes, 7 unit tests & Course Challenge on vi.khanacademy.org:
 *  - Ch1 (8 ex):  Degrees <-> Radians, Unit Circle, Special Trig Angles, Reflections/Rotations, Sinusoidal Equations (Basic & Advanced)
 *  - Ch2 (16 ex): Arithmetic & Geometric Sequences (Extend, Explicit, Recursive, Convert, Nth term), Sigma Notation, Arithmetic & Geometric Series & Word Problems
 *  - Ch3 (3 ex):  Grouped Data Mean, Median, Quartiles & Mode (Vietnamese KNTT formulas)
 *  - Ch4 (1 ex):  Points, Lines & Planes in 3D
 *  - Ch5 (25 ex): Infinite Geometric Series, Direct Substitution, Algebraic Limits (Factoring/Conjugate/Trig/Piecewise), Limits at Infinity & Unbounded Limits,
 *                 Limit Strategy & Flowchart Orderer, Graphical Limits & Continuity (Full EN/VI Alt-Text Geometry Parser), Algebraic Continuity
 *  - Ch6 (23 ex): Integer & Fractional Exponents, Radicals, Logarithms & Properties, Change of Base, Linear vs Exponential Growth & Models,
 *                 Exponential Word Problems, Interactive Log/Exp Grapher, Inverse Exp/Log Tables, Solving Exponential & Log Equations
 *  - Ch7 (1 ex):  3D Pythagorean Theorem (Rectangular Prisms, Pyramids, Cones)
 *  - Ch8 (4 ex):  Subsets of Sample Spaces, Two-Way Tables & Mutually Exclusive Events, Addition Rule (Dice & 4-part Inclusion-Exclusion), Independent Probability
 *  - Ch9 (22 ex): Graphical Derivatives, Formal/Alternate Limit Definition, Tangent Line Equations, Full Symbolic AST Differentiator (1st & 2nd Derivatives),
 *                 Mistake Analysis, Dual-Number Auto-Diff for Table Rules (Sum, Product, Quotient, Chain), Composite Function Identification
 */
(function (root) {
  'use strict';

  // =========================================================================
  // 0. Exact BigInt Rational Fraction & Base Helpers (reuses KAVSolver when present)
  // =========================================================================
  function bigAbs(a) { return a < 0n ? -a : a; }
  function bigGcd(a, b) {
    a = bigAbs(a);
    b = bigAbs(b);
    while (b !== 0n) { const t = a % b; a = b; b = t; }
    return a === 0n ? 1n : a;
  }

  class LocalFrac {
    constructor(num, den = 1n) {
      let n = BigInt(num), d = BigInt(den);
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) { n = -n; d = -d; }
      if (n === 0n) { this.n = 0n; this.d = 1n; }
      else { const g = bigGcd(n, d); this.n = n / g; this.d = d / g; }
    }
    static fromNumberString(str) {
      const s = String(str).trim().replace(/\{,\}/g, '.').replace(',', '.');
      if (!s.includes('.')) return new LocalFrac(BigInt(s), 1n);
      const [intPart, decPart] = s.split('.');
      const scale = 10n ** BigInt(decPart.length);
      const sign = s.startsWith('-') ? -1n : 1n;
      const absInt = BigInt(intPart.replace(/^[+-]/, '') || '0');
      const absDec = BigInt(decPart || '0');
      return new LocalFrac(sign * (absInt * scale + absDec), scale);
    }
    add(o) { return new LocalFrac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new LocalFrac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new LocalFrac(this.n * o.n, this.d * o.d); }
    div(o) { if (o.n === 0n) throw new Error('Div0'); return new LocalFrac(this.n * o.d, this.d * o.n); }
    neg() { return new LocalFrac(-this.n, this.d); }
    abs() { return new LocalFrac(bigAbs(this.n), this.d); }
    isZero() { return this.n === 0n; }
    isNegative() { return this.n < 0n; }
    isInteger() { return this.d === 1n; }
    equals(o) { return this.n === o.n && this.d === o.d; }
    toNumber() { return Number(this.n) / Number(this.d); }
    toPlainFraction() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
    toTerminatingDecimalOrFraction(maxPow = 4) {
      if (this.d === 1n) return `${this.n}`;
      const scale = 10n ** BigInt(maxPow);
      if (scale % this.d === 0n) {
        const scaled = bigAbs(this.n) * (scale / this.d);
        const intPart = scaled / scale;
        const remPart = (scaled % scale).toString().padStart(maxPow, '0').replace(/0+$/, '');
        const sign = this.n < 0n ? '-' : '';
        return remPart ? `${sign}${intPart}.${remPart}` : `${sign}${intPart}`;
      }
      return this.toPlainFraction();
    }
    toLatex() {
      if (this.d === 1n) return this.n.toString();
      if (this.n < 0n) return `-\\frac{${(-this.n).toString()}}{${this.d.toString()}}`;
      return `\\frac{${this.n.toString()}}{${this.d.toString()}}`;
    }
  }

  function getFracClass() {
    return (root.KAVSolver && root.KAVSolver.Frac) ? root.KAVSolver.Frac : LocalFrac;
  }

  function floatToFracT11(x, maxDen = 10000, tol = 1e-7) {
    if (!Number.isFinite(x)) return null;
    const F = getFracClass();
    if (Math.abs(x) < 1e-11) return new F(0, 1);
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    if (Math.abs(ax - Math.round(ax)) < tol) return new F(sign * Math.round(ax), 1);
    // Continued fraction best rational approximation
    let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = ax;
    for (let iter = 0; iter < 24; iter++) {
      const a = Math.floor(b);
      const h = a * h1 + h2;
      const k = a * k1 + k2;
      if (k > maxDen) break;
      h2 = h1; h1 = h; k2 = k1; k1 = k;
      if (Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)) {
        return new F(sign * h1, k1);
      }
      const rem = b - a;
      if (rem < 1e-12) break;
      b = 1 / rem;
    }
    if (k1 <= maxDen && Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)) {
      return new F(sign * h1, k1);
    }
    return null;
  }

  function roundHalfUpNumber(val, decimals) {
    if (!Number.isFinite(val)) return '';
    const d = Number(decimals) || 0;
    const sign = val < 0 ? '-' : '';
    const absVal = Math.abs(val);
    if (d < 0) {
      const place = Math.pow(10, -d);
      const rounded = Math.floor(absVal / place + 0.5 + 1e-11) * place;
      return rounded === 0 ? '0' : `${sign}${Math.round(rounded)}`;
    }
    const factor = Math.pow(10, d);
    const rounded = Math.floor(absVal * factor + 0.5 + 1e-11) / factor;
    if (rounded === 0) return '0';
    if (d === 0) return `${sign}${Math.round(rounded)}`;
    return `${sign}${rounded.toFixed(d).replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '')}`;
  }

  function detectRoundingDecimals(rawText) {
    const lc = String(rawText || '').toLowerCase();
    if (/hàng phần mười nghìn|chữ số thập phân thứ tư|bốn chữ số thập phân|4 chữ số/i.test(lc)) return 4;
    if (/hàng phần nghìn|hàng phần ngàn|hàng phần nghìn|chữ số thập phân thứ ba|ba chữ số thập phân|3 chữ số|nearest thousandth/i.test(lc)) return 3;
    if (/hàng phần trăm|hàng phần trăm|chữ số thập phân thứ hai|hai chữ số thập phân|2 chữ số|nearest hundredth/i.test(lc)) return 2;
    if (/hàng phần mười|hàng phần mười|chữ số thập phân thứ nhất|một chữ số thập phân|1 chữ số|nearest tenth/i.test(lc)) return 1;
    if (/hàng đơn vị|số nguyên gần nhất|nearest integer|nearest whole/i.test(lc)) return 0;
    if (/hàng chục(?![a-zà-ỹ])|nearest ten\b/i.test(lc)) return -1;
    if (/hàng trăm(?![a-zà-ỹ])|nearest hundred\b/i.test(lc)) return -2;
    if (/hàng nghìn(?![a-zà-ỹ])|hàng ngàn(?![a-zà-ỹ])|nearest thousand\b/i.test(lc)) return -3;
    return null;
  }

  function buildKeystrokes(latex) {
    if (root.KAVSolver && typeof root.KAVSolver.latexToKeystrokes === 'function') {
      return root.KAVSolver.latexToKeystrokes(latex);
    }
    return String(latex || '').split('');
  }

  // =========================================================================
  // 1. All 103 Toán 11 Exercise Slugs & LaTeX Normalizer
  // =========================================================================
  const TOAN_11_SLUGS = new Set([
    // Ch 1 (8)
    'degrees_to_radians', 'unit-circle', 'unit-circle-with-radians', 'trig-values-of-6-4-and-3',
    'trig-identities-from-reflections-and-rotations', 'trigonometric-functions-of-special-angles',
    'solve-basic-sinusoidal-equations', 'solve-advanced-sinusoidal-equations',
    // Ch 2 (16)
    'arithmetic_sequences_1', 'explicit-formulas-for-arithmetic-sequences', 'recursive-formulas-for-arithmetic-sequences',
    'explicit-and-recursive-formulas-of-arithmetic-sequences', 'arithmetic_sequences_2', 'evaluating-basic-sigma-notation',
    'arithmetic_series', 'sequences-as-functions', 'recursive-formulas-for-geometric-sequences',
    'explicit-and-recursive-formulas-of-geometric-sequences', 'geometric_sequences_1',
    'extend-geometric-sequences-negatives-fractions', 'geometric_sequences_2', 'geometric-series-formula',
    'geometric-series--1', 'geometric-series',
    // Ch 3 (3)
    'mean-of-grouped-data', 'median-of-grouped-data', 'mode-of-grouped-data',
    // Ch 4 (1)
    'points_lines_and_planes',
    // Ch 5 (25)
    'geometric-series-of-constants', 'find-limits-by-direct-substitution', 'identify-undefined-limits-by-direct-substitution',
    'conditions-for-using-direct-substitution', 'limits-intro', 'two-sided-limits-from-graphs',
    'limits-of-combined-functions-sums', 'limits-of-combined-functions-graphs', 'one-sided-limits-from-graphs',
    'limits-of-piecewise-functions', 'connecting-limits-and-graphical-behavior', 'limits-at-infinity-graphical',
    'limits-at-infinity-where-x-is-unbounded', 'limits-at-infinity-of-rational-functions-radicals',
    'limits-at-infinity-where-f-x--is-unbounded', 'unbounded-limits-graphical', 'infinite-limits-challenge',
    'selecting-procedures-for-calculating-limits-3', 'two-sided-limits-using-algebra', 'limits_2',
    'selecting-procedures-for-calculating-limits-2', 'continuous-functions', 'analyze-continuity-at-a-point-graphically',
    'continuity-at-a-point-algebraic', 'continuous-functions--graphs',
    // Ch 6 (23)
    'understanding-fractional-exponents', 'exponents_3', 'manipulating-fractional-exponents',
    'properties-of-integer-exponents', 'exponent_rules', 'powers-of-powers-int-exp',
    'simplify-radicals-and-exponentials', 'exponents_4', 'rational-exp-prop-challenge',
    'logarithms_2', 'logarithms_1', 'logarithms_1.5',
    'rewrite-logarithmic-expressions-using-the-change-of-base-rule', 'evaluate-logarithms-using-the-change-of-base-rule',
    'exponential-vs-linear-growth-warmup', 'understanding-linear-and-exponential-models',
    'exponential-expressions-word-problems-algebraic', 'graphs-of-exponentials-and-logarithms',
    'understanding-logs-as-inverse-exponentials',
    'solve-exponential-equations-using-properties-of-exponents--basic-',
    'solve-exponential-equations-using-properties-of-exponents-advanced',
    'using-logarithms-to-solve-exponential-equations', 'solve-exponential-equations-using-logarithms-base-2',
    // Ch 7 (1)
    'pythagorean-theorem-in-3d',
    // Ch 8 (4)
    'describing-subsets-of-sample-spaces', 'two-way-tables-venn-diagrams-probability',
    'adding-probability', 'independent_probability',
    // Ch 9 (22)
    'graphs-of-functions-and-their-derivatives', 'the-formal-and-alternate-form-of-the-derivative',
    'derivative-at-a-point-as-slope-of-tangent-line', 'power-rule-intro', 'differentiate-negative-powers',
    'differentiate-fractional-powers', 'power-rule-basic', 'differentiating-linear-functions',
    'differentiate-radical-functions-intro', 'basic-differentiation-rules', 'differentiate-rational-functions',
    'quotient_rule', 'identify-composite-functions', 'exp-log-trig-radical-composite-diff', 'chain_rule_1',
    'differentiate-sine-and-cosine', 'derivatives-of-ex-and-lnx', 'differentiate-exponential-functions-intro',
    'differentiate-products', 'product_rule', 'differentiate-quotients', 'second-derivatives'
  ]);

  function isToan11Slug(slug) {
    const s = String(slug || '');
    return TOAN_11_SLUGS.has(s) || /xe94abefcd88472f9|toan-lop-11/i.test(s);
  }

  /**
   * Normalizes Vietnamese KAV Toán 11 LaTeX quirks into clean standard LaTeX.
   */
  function normT11Latex(raw) {
    let s = String(raw || '');
    // Strip hidden TeX comments like $%\left(\right)$ or $%\dfrac{}{}$
    s = s.replace(/\$%[^$]*\$/g, '');
    s = s.replace(/%[^\n]*/g, '');
    // Strip empty placeholder fractions left over from VN translations of d/dx
    s = s.replace(/\\(?:d|t)?frac\s*\{\s*\}\s*\{\s*\}/g, '');
    // Curly apostrophes / Unicode primes -> ASCII '
    s = s.replace(/[\u2018\u2019\u2032\u02BC]/g, "'");
    s = s.replace(/\u2033/g, "''");
    s = s.replace(/[\u2212\u2013\u2014]/g, '-');
    // Escaped caret \^ -> ^
    s = s.replace(/\\\^/g, '^');
    // Size / color / display commands
    s = s.replace(/\\(?:displaystyle|textstyle|scriptstyle|scriptscriptstyle|scriptsize|tiny|small|normalsize|large|Large|LARGE|huge|Huge|phantom\{[^}]*\})\b/g, '');
    s = s.replace(/\\(?:blueE|purpleD|greenD|redD|tealD|maroonD|grayH|goldD|orangeD|pinkD|purple|blue|red|green)\s*\{/g, '{');
    s = s.replace(/\\(?:left|right|Bigl|Bigr|bigl|bigr|big|Big|bigg|Bigg)\b/g, '');
    // Normalize \dfrac / \tfrac -> \frac
    s = s.replace(/\\(?:d|t)frac\b/g, '\\frac');
    // Expand shorthand \frac12 -> \frac{1}{2}, \frac1x -> \frac{1}{x}
    s = s.replace(/\\frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])/g, '\\frac{$1}{$2}');
    s = s.replace(/\\frac\s*([0-9a-zA-Z])\s*\{/g, '\\frac{$1}{');
    // Normalize \text{sin}, \operatorname{arcsin}, etc.
    s = s.replace(/\\(?:text|mathrm|operatorname)\s*\{\s*(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|ln|log|lim)\s*\}/g, '\\$1');
    // Vietnamese decimal comma {,} -> .
    s = s.replace(/\{\s*,\s*\}/g, '.');
    // Spacing & dot quirks like ~.~ or \ln5~.~x
    s = s.replace(/~\s*\.\s*~/g, '\\cdot ');
    s = s.replace(/\\,|\\;|\\:|\\!|\\quad|\\qquad|~/g, ' ');
    // Double nested superscripts like x^{^{\frac{1}{6}}} -> x^{\frac{1}{6}}
    for (let i = 0; i < 3; i++) {
      s = s.replace(/\^\s*\{\s*\^\s*\{/g, '^{');
    }
    // Fix unclosed extra } caused by stripping ^{^{ -> ^{ : balance later if needed — better: do balanced unwrap!
    s = unwrapDoubleCarets(String(raw || ''));
    return s;
  }

  function unwrapDoubleCarets(raw) {
    let s = String(raw || '');
    s = s.replace(/\$%[^$]*\$/g, '');
    s = s.replace(/\\(?:d|t)?frac\s*\{\s*\}\s*\{\s*\}/g, '');
    s = s.replace(/[\u2018\u2019\u2032\u02BC]/g, "'");
    s = s.replace(/\u2033/g, "''");
    s = s.replace(/[\u2212\u2013\u2014]/g, '-');
    s = s.replace(/\\\^/g, '^');
    s = s.replace(/\\phantom\s*\{[^}]*\}/g, '');
    s = s.replace(/\\(?:displaystyle|textstyle|scriptstyle|scriptscriptstyle|scriptsize|footnotesize|tiny|small|normalsize|large|Large|LARGE|huge|Huge)(?![a-zA-Z])/g, '');
    s = s.replace(/\\(?:left|right|Bigl|Bigr|bigl|bigr|big|Big|bigg|Bigg)(?![a-zA-Z])/g, '');
    // Normalize \underset{SUB}{\mathop{\lim}} -> \lim_{SUB} (handles arbitrarily nested braces like \underset{x\to {{4}}}{\mathop{\lim }})
    for (let pass = 0; pass < 12; pass++) {
      const um = s.match(/\\underset\s*\{/);
      if (!um) break;
      const subGrp = readBraced(s, um.index + um[0].length - 1);
      const afterSub = s.slice(subGrp.next);
      const opM = afterSub.match(/^\s*\{\s*\\mathop\s*\{\s*\\?lim\s*\}\s*\}/);
      if (!opM) break;
      s = s.slice(0, um.index) + `\\lim_{${subGrp.content}}` + afterSub.slice(opM[0].length);
    }
    // Normalize braceless nth-root `\sqrt[5]x` -> `\sqrt[5]{x}`
    s = s.replace(/\\sqrt\s*\[\s*([^\]]+)\s*\]\s*([a-zA-Z0-9])(?![a-zA-Z0-9])/g, '\\sqrt[$1]{$2}');
    // IMPORTANT: use negative lookahead (?![a-zA-Z]) instead of \b so shorthand \dfrac16, \dfrac23, \frac x5, \frac x3 work!
    s = s.replace(/\\(?:d|t)frac(?![a-zA-Z])/g, '\\frac');
    s = s.replace(/\\frac(?:\s+([a-zA-Z])|\s*([0-9]))\s*([0-9a-zA-Z])/g, (_, a, b, c) => `\\frac{${a || b}}{${c}}`);
    s = s.replace(/\\frac(?:\s+([a-zA-Z])|\s*([0-9]))\s*\{/g, (_, a, b) => `\\frac{${a || b}}{`);
    s = s.replace(/\\frac\s*\{([^{}]+)\}\s*([0-9a-zA-Z])(?![a-zA-Z0-9])/g, '\\frac{$1}{$2}');
    // IMPORTANT: add trailing space so \text{sin}x becomes "\sin x" (never "\sinx")!
    s = s.replace(/\\(?:text|mathrm|operatorname)\s*\{\s*(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|ln|log|lim)\s*\}/g, '\\$1 ');
    s = s.replace(/\{\s*,\s*\}/g, '.');
    // Strip Vietnamese thousands thin-spaces (`10{\,}637{,}62` -> `10637.62`, `1\,000` -> `1000`, `42{~}000` -> `42000`, `25~000` -> `25000`) BEFORE turning `\,` / `~` into space!
    s = s.replace(/\{\s*\\,\s*\}/g, '');
    s = s.replace(/(\d)\s*\{\s*~+\s*\}\s*(?=\d{3}(?!\d))/g, '$1');
    s = s.replace(/(\d)(?:\\,|~)(?=\d{3}(?!\d))/g, '$1');
    // Normalize shorthand log base `\log_29` -> `\log_{2} 9`, `\log_3(-x)` -> `\log_{3} (-x)`
    s = s.replace(/\\log_([0-9a-zA-Z])(?=[0-9a-zA-Z(\\-])/g, '\\log_{$1} ');
    s = s.replace(/~\s*\.\s*~/g, '\\cdot ');
    s = s.replace(/\\,|\\;|\\:|\\!|\\quad|\\qquad|~/g, ' ');
    // Properly unwrap ^{ ^{ ... } } -> ^{ ... } preserving brace balance
    for (let pass = 0; pass < 4; pass++) {
      const m = s.match(/\^\s*\{\s*\^\s*\{/);
      if (!m) break;
      const start = m.index;
      const outerOpen = s.indexOf('{', start);
      const innerOpen = s.indexOf('{', outerOpen + 1);
      let depth = 0, j = innerOpen;
      for (; j < s.length; j++) {
        if (s[j] === '{') depth++;
        else if (s[j] === '}') { depth--; if (depth === 0) break; }
      }
      let k = j + 1;
      while (k < s.length && /\s/.test(s[k])) k++;
      if (s[k] === '}') {
        s = s.slice(0, start) + '^{' + s.slice(innerOpen + 1, j) + '}' + s.slice(k + 1);
      } else {
        break;
      }
    }
    // KAV also emits x{^{...}}: the braces wrap the superscript, not another factor.
    for (let pass = 0; pass < 20; pass++) {
      const m = s.match(/[a-zA-Z0-9)]\s*(\{\s*\^)/);
      if (!m) break;
      const at = m.index + m[0].indexOf('{');
      const group = readBraced(s, at);
      s = s.slice(0, at) + group.content + s.slice(group.next);
    }
    return s;
  }

  function readBraced(str, idx) {
    while (idx < str.length && /\s/.test(str[idx])) idx++;
    if (idx >= str.length) return { content: '', next: idx };
    if (str[idx] !== '{') {
      // Single command like \pi or single char
      if (str[idx] === '\\') {
        const m = str.slice(idx).match(/^\\[a-zA-Z]+/);
        if (m) return { content: m[0], next: idx + m[0].length };
      }
      return { content: str[idx], next: idx + 1 };
    }
    let depth = 0;
    for (let j = idx; j < str.length; j++) {
      if (str[j] === '{') depth++;
      else if (str[j] === '}') {
        depth--;
        if (depth === 0) return { content: str.slice(idx + 1, j), next: j + 1 };
      }
    }
    return { content: str.slice(idx + 1), next: str.length };
  }

  function extractMathBlocks(rawText) {
    const blocks = [];
    const s = String(rawText || '');
    let i = 0;
    while (i < s.length) {
      if (s[i] === '$') {
        const dbl = s[i + 1] === '$';
        const start = i + (dbl ? 2 : 1);
        const end = dbl ? s.indexOf('$$', start) : s.indexOf('$', start);
        if (end === -1) break;
        const inner = s.slice(start, end).trim();
        if (inner && !inner.startsWith('%')) blocks.push(inner);
        i = end + (dbl ? 2 : 1);
      } else {
        i++;
      }
    }
    return blocks;
  }

  function parseNumberLatex(rawStr) {
    const s = normT11Latex(rawStr).replace(/\$/g, '').replace(/~/g, '').trim();
    if (!s) return NaN;
    const v = evalExprT11(s, {});
    return Number.isFinite(v) ? v : NaN;
  }

  function parseFracLatex(rawStr) {
    const F = getFracClass();
    const s = normT11Latex(rawStr).replace(/\$/g, '').replace(/~/g, '').replace(/\s+/g, '');
    if (!s) return null;
    const fracM = s.match(/^([+-]?)\\frac\{([+-]?\d+)\}\{([+-]?\d+)\}$/);
    if (fracM) {
      const sign = fracM[1] === '-' ? -1n : 1n;
      return new F(sign * BigInt(fracM[2]), BigInt(fracM[3]));
    }
    const plainFrac = s.match(/^([+-]?\d+)\/([+-]?\d+)$/);
    if (plainFrac) return new F(BigInt(plainFrac[1]), BigInt(plainFrac[2]));
    const decM = s.match(/^([+-]?\d+(?:\.\d+)?)$/);
    if (decM) return F.fromNumberString(decM[1]);
    const v = evalExprT11(s, {});
    return Number.isFinite(v) ? floatToFracT11(v) : null;
  }

  // =========================================================================
  // 2. Recursive-Descent LaTeX -> Math AST Parser, Evaluator, Symbolic Diff & Dual-Number AutoDiff
  // =========================================================================
  const KNOWN_FUNCS = new Set([
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
    'arcsin', 'arccos', 'arctan',
    'ln', 'log', 'sqrt', 'abs', 'exp'
  ]);

  function tokenizeLatex(rawExpr) {
    let s = normT11Latex(rawExpr)
      .replace(/\$/g, '')
      .replace(/~/g, ' ')
      .replace(/\\degree\b/g, '°')
      .replace(/\^\s*\{\s*\\circ\s*\}/g, '°')
      .replace(/\^\s*\\circ\b/g, '°')
      .replace(/\\cdot/g, '*')
      .replace(/\\times/g, '*')
      .replace(/\\div/g, '/')
      .replace(/\\infty/g, 'INF');

    // Convert \sqrt[n]{u} -> __nroot(n, u) and \sqrt{u} -> sqrt(u)
    // Convert \frac{a}{b} -> ((a)/(b))
    // Convert \log_{b}{u} or \log_b(u) -> __logb(b, u)
    // We handle these cleanly in the tokenizer/parser!
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '\\') {
        const m = s.slice(i).match(/^\\([a-zA-Z]+|[^a-zA-Z\s])/);
        if (m) {
          const cmd = m[1];
          i += m[0].length;
          if (cmd === 'frac') { tokens.push({ t: 'FRAC' }); continue; }
          if (cmd === 'sqrt') { tokens.push({ t: 'SQRT' }); continue; }
          if (cmd === 'pi') { tokens.push({ t: 'CONST', v: 'pi' }); continue; }
          if (cmd === 'log') { tokens.push({ t: 'LOG' }); continue; }
          if (KNOWN_FUNCS.has(cmd)) { tokens.push({ t: 'FUNC', v: cmd }); continue; }
          if (cmd === '{' || cmd === '}') continue;
          continue;
        }
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        let j = i;
        while (j < s.length && /[0-9.]/.test(s[j])) j++;
        tokens.push({ t: 'NUM', v: Number(s.slice(i, j)) });
        i = j;
        continue;
      }
      if (ch === '°') { tokens.push({ t: 'DEG' }); i++; continue; }
      if (ch === '|') { tokens.push({ t: 'PIPE' }); i++; continue; }
      if ('+-*/^_()[]{},'.includes(ch)) {
        tokens.push({ t: ch });
        i++;
        continue;
      }
      if (ch === "'") {
        let cnt = 0;
        while (s[i] === "'") { cnt++; i++; }
        tokens.push({ t: 'PRIME', v: cnt });
        continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        // Check multi-letter known functions like sin, cos, ln, log, tan, cot, arcsin, INF
        const wordM = s.slice(i).match(/^(arcsin|arccos|arctan|sqrt|sin|cos|tan|cot|sec|csc|log|ln|exp|abs|INF|pi)(?![a-zA-Z])/);
        if (wordM) {
          const w = wordM[1];
          i += w.length;
          if (w === 'pi') tokens.push({ t: 'CONST', v: 'pi' });
          else if (w === 'INF') tokens.push({ t: 'CONST', v: 'inf' });
          else if (w === 'log') tokens.push({ t: 'LOG' });
          else if (w === 'sqrt') tokens.push({ t: 'SQRT' });
          else tokens.push({ t: 'FUNC', v: w });
          continue;
        }
        // Single variable letter (e.g. x, t, n, k, e, f, g, h, a, b, c, y, u)
        tokens.push({ t: 'VAR', v: ch });
        i++;
        continue;
      }
      i++;
    }
    return tokens;
  }

  function parseLatexToAST(rawExpr, options = {}) {
    const abstractFns = options.abstractFns || new Set(); // e.g. Set(['f', 'g', 'h'])
    const tokens = tokenizeLatex(rawExpr);
    let pos = 0;
    const peek = (off = 0) => tokens[pos + off] || { t: 'EOF' };
    const consume = () => tokens[pos++];

    function canStartImplicitMul(tok) {
      return (
        tok.t === 'NUM' || tok.t === 'VAR' || tok.t === 'CONST' ||
        tok.t === 'FUNC' || tok.t === 'LOG' || tok.t === 'SQRT' ||
        tok.t === 'FRAC' || tok.t === '(' || tok.t === '{'
      );
    }

    function parseExpr() {
      let left = parseTerm();
      while (peek().t === '+' || peek().t === '-') {
        const op = consume().t;
        const right = parseTerm();
        left = { op, l: left, r: right };
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (true) {
        const p = peek();
        if (p.t === '*' || p.t === '/') {
          const op = consume().t;
          const right = parseUnary();
          left = { op, l: left, r: right };
        } else if (canStartImplicitMul(p)) {
          // Do not consume if it's a bare closing context
          const right = parsePower();
          left = { op: '*', l: left, r: right };
        } else {
          break;
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek().t === '+') { consume(); return parseUnary(); }
      if (peek().t === '-') { consume(); return { op: 'neg', a: parseUnary() }; }
      return parsePower();
    }

    function parsePower() {
      let base = parsePostfix();
      if (peek().t === '^') {
        consume();
        const exp = parsePowerArg();
        base = { op: '^', l: base, r: exp };
      }
      // Handle trailing degree symbol on base (e.g. 330^\circ)
      if (peek().t === 'DEG') {
        consume();
        base = { op: 'deg', a: base };
      }
      return base;
    }

    function parsePowerArg() {
      if (peek().t === '-') { consume(); return { op: 'neg', a: parsePowerArg() }; }
      if (peek().t === '+') { consume(); return parsePowerArg(); }
      if (peek().t === '{') {
        consume();
        const inner = parseExpr();
        if (peek().t === '}') consume();
        return inner;
      }
      return parsePrimary();
    }

    function parsePostfix() {
      let node = parsePrimary();
      if (peek().t === 'DEG') {
        consume();
        node = { op: 'deg', a: node };
      }
      if (peek().t === 'PRIME') {
        const order = consume().v;
        // If followed by (arg), like f'(x)
        if (node.op === 'var' && peek().t === '(') {
          consume();
          const arg = parseExpr();
          if (peek().t === ')') consume();
          return { op: 'call', fn: node.v, prime: order, arg };
        }
        return { op: 'deriv', a: node, order };
      }
      return node;
    }

    function parseGroupOrSingle() {
      if (peek().t === '{') {
        consume();
        const e = parseExpr();
        if (peek().t === '}') consume();
        return e;
      }
      if (peek().t === '(') {
        consume();
        const e = parseExpr();
        if (peek().t === ')') consume();
        return e;
      }
      if (peek().t === '[') {
        consume();
        const e = parseExpr();
        if (peek().t === ']') consume();
        return e;
      }
      return parsePrimary();
    }

    function parseFuncArg() {
      if (peek().t === '(' || peek().t === '{' || peek().t === '[') {
        return parseGroupOrSingle();
      }
      // Allow trig/log argument like \sin 2x, \cos 30x, \ln x, \sin 330^\circ, \log_5 x
      let arg = parseUnaryNoMulStop();
      while (peek().t === 'VAR' || peek().t === 'CONST' || peek().t === 'FRAC' || peek().t === 'SQRT') {
        const right = parsePower();
        arg = { op: '*', l: arg, r: right };
      }
      if (peek().t === 'DEG') { consume(); arg = { op: 'deg', a: arg }; }
      return arg;
    }

    function parseUnaryNoMulStop() {
      if (peek().t === '-') { consume(); return { op: 'neg', a: parsePower() }; }
      if (peek().t === '+') { consume(); return parsePower(); }
      return parsePower();
    }

    function parsePrimary() {
      const p = peek();
      if (p.t === 'NUM') { consume(); return { op: 'num', v: p.v }; }
      if (p.t === 'CONST') { consume(); return { op: 'const', v: p.v }; }
      if (p.t === 'FRAC') {
        consume();
        const num = parseGroupOrSingle();
        const den = parseGroupOrSingle();
        return { op: '/', l: num, r: den };
      }
      if (p.t === 'SQRT') {
        consume();
        let nNode = null;
        if (peek().t === '[') {
          consume();
          nNode = parseExpr();
          if (peek().t === ']') consume();
        }
        const arg = parseGroupOrSingle();
        if (nNode) return { op: 'nroot', n: nNode, a: arg };
        return { op: 'fn', fn: 'sqrt', a: arg };
      }
      if (p.t === 'LOG') {
        consume();
        let baseNode = { op: 'num', v: 10 };
        let powerExp = null;
        if (peek().t === '_') {
          consume();
          baseNode = parseGroupOrSingle();
        }
        if (peek().t === '^') {
          consume();
          powerExp = parsePowerArg();
        }
        const arg = parseFuncArg();
        const logNode = { op: 'logb', base: baseNode, a: arg };
        return powerExp ? { op: '^', l: logNode, r: powerExp } : logNode;
      }
      if (p.t === 'FUNC') {
        consume();
        let powerExp = null;
        if (peek().t === '^') {
          consume();
          powerExp = parsePowerArg();
        }
        const arg = parseFuncArg();
        const fnNode = { op: 'fn', fn: p.v, a: arg };
        return powerExp ? { op: '^', l: fnNode, r: powerExp } : fnNode;
      }
      if (p.t === 'VAR') {
        consume();
        // Check subscript (ignore or encode like a_1 -> var a1)
        let name = p.v;
        if (peek().t === '_') {
          consume();
          const sub = parseGroupOrSingle();
          if (sub.op === 'num') name = `${name}_${sub.v}`;
          else if (sub.op === 'var') name = `${name}_${sub.v}`;
        }
        // Check if this is an abstract function call like f(x), g(h(x)), f'(x)
        if (abstractFns.has(name)) {
          let pr = 0;
          if (peek().t === 'PRIME') pr = consume().v;
          if (peek().t === '(') {
            consume();
            const arg = parseExpr();
            if (peek().t === ')') consume();
            return { op: 'call', fn: name, prime: pr, arg };
          }
        }
        if (name === 'e') return { op: 'const', v: 'e' };
        return { op: 'var', v: name };
      }
      if (p.t === '(' || p.t === '{' || p.t === '[') {
        const closeMap = { '(': ')', '{': '}', '[': ']' };
        const closeTok = closeMap[consume().t];
        const inner = parseExpr();
        if (peek().t === closeTok) consume();
        return inner;
      }
      if (p.t === 'PIPE') {
        consume();
        const inner = parseExpr();
        if (peek().t === 'PIPE') consume();
        return { op: 'fn', fn: 'abs', a: inner };
      }
      return { op: 'num', v: NaN };
    }

    const ast = parseExpr();
    return ast;
  }

  function safePow(base, exp) {
    if (!Number.isFinite(base) || !Number.isFinite(exp)) return NaN;
    if (base >= 0) return Math.pow(base, exp);
    // Negative base with integer or odd-denominator rational exponent
    if (Math.abs(exp - Math.round(exp)) < 1e-10) return Math.pow(base, Math.round(exp));
    const fr = floatToFracT11(exp, 50, 1e-9);
    if (fr && fr.d % 2n === 1n) {
      const mag = Math.pow(Math.abs(base), Number(fr.n) / Number(fr.d));
      return (fr.n % 2n === 0n) ? mag : -mag;
    }
    return NaN;
  }

  function evalAST(node, env = {}, fnTable = null) {
    if (!node) return NaN;
    switch (node.op) {
      case 'num': return node.v;
      case 'const':
        if (node.v === 'pi') return Math.PI;
        if (node.v === 'e') return Math.E;
        if (node.v === 'inf') return Infinity;
        return NaN;
      case 'var':
        if (Object.prototype.hasOwnProperty.call(env, node.v)) return env[node.v];
        if (node.v === 'e') return Math.E;
        return NaN;
      case 'neg': return -evalAST(node.a, env, fnTable);
      case 'deg': return evalAST(node.a, env, fnTable) * Math.PI / 180;
      case '+': return evalAST(node.l, env, fnTable) + evalAST(node.r, env, fnTable);
      case '-': return evalAST(node.l, env, fnTable) - evalAST(node.r, env, fnTable);
      case '*': return evalAST(node.l, env, fnTable) * evalAST(node.r, env, fnTable);
      case '/': return evalAST(node.l, env, fnTable) / evalAST(node.r, env, fnTable);
      case '^': return safePow(evalAST(node.l, env, fnTable), evalAST(node.r, env, fnTable));
      case 'nroot': {
        const n = evalAST(node.n, env, fnTable);
        const a = evalAST(node.a, env, fnTable);
        return safePow(a, 1 / n);
      }
      case 'logb': {
        const b = evalAST(node.base, env, fnTable);
        const a = evalAST(node.a, env, fnTable);
        if (b <= 0 || Math.abs(b - 1) < 1e-12 || a <= 0) return NaN;
        return Math.log(a) / Math.log(b);
      }
      case 'fn': {
        const a = evalAST(node.a, env, fnTable);
        switch (node.fn) {
          case 'sin': return Math.sin(a);
          case 'cos': return Math.cos(a);
          case 'tan': return Math.tan(a);
          case 'cot': return 1 / Math.tan(a);
          case 'sec': return 1 / Math.cos(a);
          case 'csc': return 1 / Math.sin(a);
          case 'arcsin': return Math.asin(a);
          case 'arccos': return Math.acos(a);
          case 'arctan': return Math.atan(a);
          case 'ln': return a > 0 ? Math.log(a) : NaN;
          case 'log': return a > 0 ? Math.log10(a) : NaN;
          case 'sqrt': return a >= 0 ? Math.sqrt(a) : NaN;
          case 'abs': return Math.abs(a);
          case 'exp': return Math.exp(a);
          default: return NaN;
        }
      }
      case 'deriv': {
        const dAst = node.order === 2 ? diffAST(diffAST(node.a, 'x'), 'x') : diffAST(node.a, 'x');
        return evalAST(dAst, env, fnTable);
      }
      case 'call': {
        if (fnTable && fnTable[node.fn]) {
          const xVal = evalAST(node.arg, env, fnTable);
          return fnTable[node.fn](xVal, node.prime || 0);
        }
        return NaN;
      }
      default: return NaN;
    }
  }

  function evalExprT11(rawExpr, env = {}, options = {}) {
    try {
      const ast = parseLatexToAST(rawExpr, options);
      return evalAST(ast, env, options.fnTable || null);
    } catch (_) {
      return NaN;
    }
  }

  /**
   * Dual-Number Automatic Differentiation: evaluates { val, der } for arbitrary compositions
   * of explicit functions AND abstract table functions f, g, h!
   */
  function evalDualAST(node, env, fnTable, varName = 'x') {
    const D = (v, d = 0) => ({ v, d });
    if (!node) return D(NaN, NaN);
    switch (node.op) {
      case 'num': return D(node.v, 0);
      case 'const':
        if (node.v === 'pi') return D(Math.PI, 0);
        if (node.v === 'e') return D(Math.E, 0);
        return D(NaN, NaN);
      case 'var':
        if (node.v === varName) return D(env[varName], 1);
        if (Object.prototype.hasOwnProperty.call(env, node.v)) return D(env[node.v], 0);
        return D(NaN, NaN);
      case 'neg': { const a = evalDualAST(node.a, env, fnTable, varName); return D(-a.v, -a.d); }
      case '+': {
        const l = evalDualAST(node.l, env, fnTable, varName);
        const r = evalDualAST(node.r, env, fnTable, varName);
        return D(l.v + r.v, l.d + r.d);
      }
      case '-': {
        const l = evalDualAST(node.l, env, fnTable, varName);
        const r = evalDualAST(node.r, env, fnTable, varName);
        return D(l.v - r.v, l.d - r.d);
      }
      case '*': {
        const l = evalDualAST(node.l, env, fnTable, varName);
        const r = evalDualAST(node.r, env, fnTable, varName);
        return D(l.v * r.v, l.d * r.v + l.v * r.d);
      }
      case '/': {
        const l = evalDualAST(node.l, env, fnTable, varName);
        const r = evalDualAST(node.r, env, fnTable, varName);
        return D(l.v / r.v, (l.d * r.v - l.v * r.d) / (r.v * r.v));
      }
      case '^': {
        const l = evalDualAST(node.l, env, fnTable, varName);
        const r = evalDualAST(node.r, env, fnTable, varName);
        const val = safePow(l.v, r.v);
        if (r.d === 0) {
          // Power rule u^c
          const der = r.v * safePow(l.v, r.v - 1) * l.d;
          return D(val, der);
        }
        if (l.d === 0 && l.v > 0) {
          // Exponential rule a^u
          return D(val, val * Math.log(l.v) * r.d);
        }
        // General u^v
        return D(val, val * (r.d * Math.log(l.v) + r.v * l.d / l.v));
      }
      case 'nroot': {
        const n = evalDualAST(node.n, env, fnTable, varName);
        const a = evalDualAST(node.a, env, fnTable, varName);
        const exp = 1 / n.v;
        return D(safePow(a.v, exp), exp * safePow(a.v, exp - 1) * a.d);
      }
      case 'logb': {
        const b = evalDualAST(node.base, env, fnTable, varName);
        const a = evalDualAST(node.a, env, fnTable, varName);
        return D(Math.log(a.v) / Math.log(b.v), a.d / (a.v * Math.log(b.v)));
      }
      case 'fn': {
        const a = evalDualAST(node.a, env, fnTable, varName);
        switch (node.fn) {
          case 'sin': return D(Math.sin(a.v), Math.cos(a.v) * a.d);
          case 'cos': return D(Math.cos(a.v), -Math.sin(a.v) * a.d);
          case 'tan': return D(Math.tan(a.v), a.d / (Math.cos(a.v) ** 2));
          case 'cot': return D(1 / Math.tan(a.v), -a.d / (Math.sin(a.v) ** 2));
          case 'ln': return D(Math.log(a.v), a.d / a.v);
          case 'log': return D(Math.log10(a.v), a.d / (a.v * Math.LN10));
          case 'sqrt': return D(Math.sqrt(a.v), a.d / (2 * Math.sqrt(a.v)));
          case 'exp': return D(Math.exp(a.v), Math.exp(a.v) * a.d);
          default: return D(NaN, NaN);
        }
      }
      case 'call': {
        const arg = evalDualAST(node.arg, env, fnTable, varName);
        const fnObj = fnTable && fnTable[node.fn];
        if (!fnObj) return D(NaN, NaN);
        if (fnObj.ast) {
          const innerEnv = { ...env, [fnObj.varName || 'x']: arg.v };
          const sub = evalDualAST(fnObj.ast, innerEnv, fnTable, fnObj.varName || 'x');
          return D(sub.v, sub.d * arg.d);
        }
        const fVal = fnObj.val ? fnObj.val(arg.v) : NaN;
        const fpVal = fnObj.der ? fnObj.der(arg.v) : NaN;
        return D(fVal, fpVal * arg.d);
      }
      default: return D(NaN, NaN);
    }
  }

  /**
   * True Symbolic AST Differentiator + Algebraic Simplifier + Clean LaTeX Printer
   */
  function astHasVar(node, v) {
    if (!node) return false;
    if (node.op === 'var') return node.v === v;
    if (node.op === 'num' || node.op === 'const') return false;
    return astHasVar(node.a, v) || astHasVar(node.l, v) || astHasVar(node.r, v) || astHasVar(node.base, v) || astHasVar(node.n, v);
  }

  function diffAST(node, v = 'x') {
    if (!node) return { op: 'num', v: 0 };
    if (!astHasVar(node, v)) return { op: 'num', v: 0 };
    switch (node.op) {
      case 'var': return { op: 'num', v: node.v === v ? 1 : 0 };
      case 'neg': return { op: 'neg', a: diffAST(node.a, v) };
      case '+': return { op: '+', l: diffAST(node.l, v), r: diffAST(node.r, v) };
      case '-': return { op: '-', l: diffAST(node.l, v), r: diffAST(node.r, v) };
      case '*': {
        if (!astHasVar(node.l, v)) return { op: '*', l: node.l, r: diffAST(node.r, v) };
        if (!astHasVar(node.r, v)) return { op: '*', l: diffAST(node.l, v), r: node.r };
        return {
          op: '+',
          l: { op: '*', l: diffAST(node.l, v), r: node.r },
          r: { op: '*', l: node.l, r: diffAST(node.r, v) }
        };
      }
      case '/': {
        if (!astHasVar(node.r, v)) return { op: '/', l: diffAST(node.l, v), r: node.r };
        if (!astHasVar(node.l, v)) {
          // (c / u)' = -c * u' / u^2
          return {
            op: '/',
            l: { op: 'neg', a: { op: '*', l: node.l, r: diffAST(node.r, v) } },
            r: { op: '^', l: node.r, r: { op: 'num', v: 2 } }
          };
        }
        return {
          op: '/',
          l: {
            op: '-',
            l: { op: '*', l: diffAST(node.l, v), r: node.r },
            r: { op: '*', l: node.l, r: diffAST(node.r, v) }
          },
          r: { op: '^', l: node.r, r: { op: 'num', v: 2 } }
        };
      }
      case '^': {
        const baseHas = astHasVar(node.l, v);
        const expHas = astHasVar(node.r, v);
        if (baseHas && !expHas) {
          // (u^c)' = c * u^(c-1) * u'
          const expMinus1 = simplifyAST({ op: '-', l: node.r, r: { op: 'num', v: 1 } });
          return {
            op: '*',
            l: { op: '*', l: node.r, r: { op: '^', l: node.l, r: expMinus1 } },
            r: diffAST(node.l, v)
          };
        }
        if (!baseHas && expHas) {
          // (a^u)' = a^u * ln(a) * u'  (or e^u * u')
          const du = diffAST(node.r, v);
          if (node.l.op === 'const' && node.l.v === 'e') {
            return { op: '*', l: node, r: du };
          }
          return {
            op: '*',
            l: { op: '*', l: { op: 'fn', fn: 'ln', a: node.l }, r: node },
            r: du
          };
        }
        // u^v = exp(v ln u)
        return diffAST({ op: 'fn', fn: 'exp', a: { op: '*', l: node.r, r: { op: 'fn', fn: 'ln', a: node.l } } }, v);
      }
      case 'nroot': {
        const exp = { op: '/', l: { op: 'num', v: 1 }, r: node.n };
        return diffAST({ op: '^', l: node.a, r: exp }, v);
      }
      case 'logb': {
        const du = diffAST(node.a, v);
        return {
          op: '/',
          l: du,
          r: { op: '*', l: node.a, r: { op: 'fn', fn: 'ln', a: node.base } }
        };
      }
      case 'fn': {
        const u = node.a;
        const du = diffAST(u, v);
        switch (node.fn) {
          case 'sin': return { op: '*', l: { op: 'fn', fn: 'cos', a: u }, r: du };
          case 'cos': return { op: '*', l: { op: 'neg', a: { op: 'fn', fn: 'sin', a: u } }, r: du };
          case 'tan': return { op: '/', l: du, r: { op: '^', l: { op: 'fn', fn: 'cos', a: u }, r: { op: 'num', v: 2 } } };
          case 'cot': return { op: '/', l: { op: 'neg', a: du }, r: { op: '^', l: { op: 'fn', fn: 'sin', a: u }, r: { op: 'num', v: 2 } } };
          case 'ln': return { op: '/', l: du, r: u };
          case 'log': return { op: '/', l: du, r: { op: '*', l: u, r: { op: 'fn', fn: 'ln', a: { op: 'num', v: 10 } } } };
          case 'exp': return { op: '*', l: node, r: du };
          case 'sqrt': return { op: '/', l: du, r: { op: '*', l: { op: 'num', v: 2 }, r: node } };
          default: return { op: 'num', v: 0 };
        }
      }
      default: return { op: 'num', v: 0 };
    }
  }

  function isNumVal(n, val) {
    return n && n.op === 'num' && Math.abs(n.v - val) < 1e-12;
  }

  function simplifyAST(node) {
    if (!node) return node;
    const n = { ...node };
    if (n.a) n.a = simplifyAST(n.a);
    if (n.l) n.l = simplifyAST(n.l);
    if (n.r) n.r = simplifyAST(n.r);
    if (n.base) n.base = simplifyAST(n.base);
    if (n.n) n.n = simplifyAST(n.n);

    if (n.op === 'neg') {
      if (n.a.op === 'num') return { op: 'num', v: -n.a.v };
      if (n.a.op === 'neg') return n.a.a;
      return n;
    }
    if (n.op === '+') {
      if (isNumVal(n.l, 0)) return n.r;
      if (isNumVal(n.r, 0)) return n.l;
      if (n.l.op === 'num' && n.r.op === 'num') return { op: 'num', v: n.l.v + n.r.v };
      if (n.r.op === 'neg') return simplifyAST({ op: '-', l: n.l, r: n.r.a });
      if (n.r.op === 'num' && n.r.v < 0) return simplifyAST({ op: '-', l: n.l, r: { op: 'num', v: -n.r.v } });
      return n;
    }
    if (n.op === '-') {
      if (isNumVal(n.r, 0)) return n.l;
      if (isNumVal(n.l, 0)) return simplifyAST({ op: 'neg', a: n.r });
      if (n.l.op === 'num' && n.r.op === 'num') return { op: 'num', v: n.l.v - n.r.v };
      if (n.r.op === 'neg') return simplifyAST({ op: '+', l: n.l, r: n.r.a });
      // Rational subtraction a/b - 1 = (a-b)/b
      if (n.l.op === '/' && n.l.l.op === 'num' && n.l.r.op === 'num' && n.r.op === 'num') {
        const F = getFracClass();
        const res = new F(Math.round(n.l.l.v), Math.round(n.l.r.v)).sub(new F(Math.round(n.r.v), 1));
        return res.d === 1n ? { op: 'num', v: Number(res.n) } : { op: '/', l: { op: 'num', v: Number(res.n) }, r: { op: 'num', v: Number(res.d) } };
      }
      return n;
    }
    if (n.op === '*') {
      if (isNumVal(n.l, 0) || isNumVal(n.r, 0)) return { op: 'num', v: 0 };
      if (isNumVal(n.l, 1)) return n.r;
      if (isNumVal(n.r, 1)) return n.l;
      if (isNumVal(n.l, -1)) return simplifyAST({ op: 'neg', a: n.r });
      if (isNumVal(n.r, -1)) return simplifyAST({ op: 'neg', a: n.l });
      if (n.l.op === 'num' && n.r.op === 'num') return { op: 'num', v: n.l.v * n.r.v };
      // Pull numbers to the left & fold associative constant factors: (c1 * A) * c2 -> (c1*c2) * A
      if (n.r.op === 'num' && n.l.op !== 'num') return simplifyAST({ op: '*', l: n.r, r: n.l });
      if (n.l.op === 'num' && n.r.op === '*' && n.r.l.op === 'num') {
        return simplifyAST({ op: '*', l: { op: 'num', v: n.l.v * n.r.l.v }, r: n.r.r });
      }
      if (n.l.op === '*' && n.l.l.op === 'num' && n.r.op === 'num') {
        return simplifyAST({ op: '*', l: { op: 'num', v: n.l.l.v * n.r.v }, r: n.l.r });
      }
      if (n.l.op === 'neg') return simplifyAST({ op: 'neg', a: { op: '*', l: n.l.a, r: n.r } });
      if (n.r.op === 'neg') return simplifyAST({ op: 'neg', a: { op: '*', l: n.l, r: n.r.a } });
      // (a/b) * c -> (a*c)/b when a,b,c numbers
      if (n.l.op === '/' && n.l.l.op === 'num' && n.l.r.op === 'num' && n.r.op === 'num') {
        const F = getFracClass();
        const res = new F(Math.round(n.l.l.v * n.r.v), Math.round(n.l.r.v));
        return res.d === 1n ? { op: 'num', v: Number(res.n) } : { op: '/', l: { op: 'num', v: Number(res.n) }, r: { op: 'num', v: Number(res.d) } };
      }
      // (1/x) * x^k -> x^(k-1)
      if (n.l.op === '/' && isNumVal(n.l.l, 1) && n.l.r.op === 'var' && n.r.op === '^' && n.r.l.op === 'var' && n.r.l.v === n.l.r.v && n.r.r.op === 'num') {
        return simplifyAST({ op: '^', l: n.r.l, r: { op: 'num', v: n.r.r.v - 1 } });
      }
      return n;
    }
    if (n.op === '/') {
      if (isNumVal(n.l, 0)) return { op: 'num', v: 0 };
      if (isNumVal(n.r, 1)) return n.l;
      if (n.l.op === 'neg') return simplifyAST({ op: 'neg', a: { op: '/', l: n.l.a, r: n.r } });
      if (n.l.op === 'num' && n.l.v < 0) return simplifyAST({ op: 'neg', a: { op: '/', l: { op: 'num', v: -n.l.v }, r: n.r } });
      if (n.l.op === 'num' && n.r.op === 'num' && Number.isInteger(n.l.v) && Number.isInteger(n.r.v) && n.r.v !== 0) {
        const F = getFracClass();
        const f = new F(n.l.v, n.r.v);
        if (f.d === 1n) return { op: 'num', v: Number(f.n) };
        return { op: '/', l: { op: 'num', v: Number(f.n) }, r: { op: 'num', v: Number(f.d) } };
      }
      // Cancel common variable powers & integer coefficients in monomial fractions (e.g. (2*x)/x^4 -> 2/x^3)
      const splitMono = (nd) => {
        if (nd.op === 'num') return { c: nd.v, v: null, p: 0 };
        if (nd.op === 'var') return { c: 1, v: nd.v, p: 1 };
        if (nd.op === '^' && nd.l.op === 'var' && nd.r.op === 'num') return { c: 1, v: nd.l.v, p: nd.r.v };
        if (nd.op === '*' && nd.l.op === 'num') {
          const r = splitMono(nd.r);
          return r ? { c: nd.l.v * r.c, v: r.v, p: r.p } : null;
        }
        return null;
      };
      const lm = splitMono(n.l), rm = splitMono(n.r);
      if (lm && rm && rm.c !== 0 && Number.isInteger(lm.c) && Number.isInteger(rm.c)) {
        const F = getFracClass();
        const cf = new F(lm.c, rm.c);
        const sameV = lm.v && rm.v && lm.v === rm.v;
        if (sameV || cf.n !== BigInt(lm.c) || cf.d !== BigInt(rm.c)) {
          const remP = sameV ? lm.p - rm.p : 0;
          const vName = sameV ? lm.v : (lm.v || rm.v);
          const buildSide = (coef, v, p) => {
            const pNode = p === 0 ? null : (p === 1 ? { op: 'var', v } : { op: '^', l: { op: 'var', v }, r: { op: 'num', v: p } });
            if (!pNode) return { op: 'num', v: coef };
            return coef === 1 ? pNode : { op: '*', l: { op: 'num', v: coef }, r: pNode };
          };
          const numNode = sameV
            ? buildSide(Number(cf.n), vName, remP > 0 ? remP : 0)
            : buildSide(Number(cf.n), lm.v, lm.p);
          const denNode = sameV
            ? buildSide(Number(cf.d), vName, remP < 0 ? -remP : 0)
            : buildSide(Number(cf.d), rm.v, rm.p);
          if (denNode.op === 'num' && denNode.v === 1) return simplifyAST(numNode);
          return { op: '/', l: numNode, r: denNode };
        }
      }
      return n;
    }
    if (n.op === '^') {
      if (isNumVal(n.r, 0)) return { op: 'num', v: 1 };
      if (isNumVal(n.r, 1)) return n.l;
      if (n.l.op === '^' && n.l.r.op === 'num' && n.r.op === 'num') {
        return simplifyAST({ op: '^', l: n.l.l, r: { op: 'num', v: n.l.r.v * n.r.v } });
      }
      return n;
    }
    return n;
  }

  function astToLatex(node, parentPrec = 0) {
    if (!node) return '';
    switch (node.op) {
      case 'num': {
        if (Math.abs(node.v - Math.round(node.v)) < 1e-10) return String(Math.round(node.v));
        const fr = floatToFracT11(node.v, 1000, 1e-8);
        return fr ? fr.toLatex() : String(Number(node.v.toFixed(6)));
      }
      case 'const':
        return node.v === 'pi' ? '\\pi' : node.v;
      case 'var':
        return node.v;
      case 'neg': {
        const inner = astToLatex(node.a, 3);
        const s = (node.a.op === '+' || node.a.op === '-') ? `-(${inner})` : `-${inner}`;
        return parentPrec > 3 ? `(${s})` : s;
      }
      case '+': {
        const s = `${astToLatex(node.l, 1)}+${astToLatex(node.r, 1)}`;
        return parentPrec > 1 ? `(${s})` : s;
      }
      case '-': {
        const rStr = (node.r.op === '+' || node.r.op === '-') ? `(${astToLatex(node.r, 1)})` : astToLatex(node.r, 2);
        const s = `${astToLatex(node.l, 1)}-${rStr}`;
        return parentPrec > 1 ? `(${s})` : s;
      }
      case '*': {
        const lStr = astToLatex(node.l, 2);
        const rStr = astToLatex(node.r, 2);
        const needDot =
          (/[0-9]$/.test(lStr) && /^[0-9\\-]/.test(rStr) && !/^\\(?:sin|cos|tan|cot|ln|log|pi|sqrt)/.test(rStr)) ||
          (/\)$/.test(lStr) && /^[0-9]/.test(rStr)) ||
          (node.l.op === '^' && node.r.op === '^') ||
          (node.l.op === 'fn' && (node.r.op === 'fn' || node.r.op === 'var' || node.r.op === '^' || node.r.op === '*'));
        const sep = needDot ? '\\cdot ' : '';
        const s = `${lStr}${sep}${rStr}`;
        return parentPrec > 2 ? `(${s})` : s;
      }
      case '/': {
        const lStr = astToLatex(node.l, 0);
        const rStr = astToLatex(node.r, 0);
        if (node.l.op === 'num' && node.l.v < 0 && node.r.op === 'num' && node.r.v > 0) {
          return `-\\frac{${astToLatex({ op: 'num', v: -node.l.v }, 0)}}{${rStr}}`;
        }
        return `\\frac{${lStr}}{${rStr}}`;
      }
      case '^': {
        if (node.l.op === 'fn' && ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'].includes(node.l.fn)) {
          const eStr = astToLatex(node.r, 0);
          const aStr = astToLatex(node.l.a, 0);
          return `\\${node.l.fn}^{${eStr}}(${aStr})`;
        }
        const needsParenBase = node.l.op === '+' || node.l.op === '-' || node.l.op === '*' || node.l.op === '/' || node.l.op === 'neg' || node.l.op === '^' || (node.l.op === 'num' && node.l.v < 0);
        const bStr = needsParenBase ? `(${astToLatex(node.l, 0)})` : astToLatex(node.l, 4);
        const eStr = astToLatex(node.r, 0);
        return `${bStr}^{${eStr}}`;
      }
      case 'nroot':
        return `\\sqrt[${astToLatex(node.n, 0)}]{${astToLatex(node.a, 0)}}`;
      case 'logb': {
        const bStr = astToLatex(node.base, 0);
        const aStr = astToLatex(node.a, 0);
        return bStr === '10' ? `\\log(${aStr})` : `\\log_{${bStr}}(${aStr})`;
      }
      case 'fn': {
        const aStr = astToLatex(node.a, 0);
        if (node.fn === 'sqrt') return `\\sqrt{${aStr}}`;
        if (node.fn === 'abs') return `|${aStr}|`;
        if (node.fn === 'exp') return `e^{${aStr}}`;
        return `\\${node.fn}(${aStr})`;
      }
      default: return '';
    }
  }

  /**
   * Formats a finite real number into exact symbolic LaTeX (integer, fraction, radical, pi multiple)
   * or rounded decimal when roundingDecimals is specified.
   */
  function formatExactNumberT11(val, { roundingDecimals = null, allowRadical = true, allowPi = false } = {}) {
    if (!Number.isFinite(val)) return null;
    if (roundingDecimals !== null && roundingDecimals !== undefined) {
      const s = roundHalfUpNumber(val, roundingDecimals);
      return { latex: s, plainNumeric: s, keystrokes: buildKeystrokes(s) };
    }
    if (Math.abs(val) < 1e-10) {
      return { latex: '0', plainNumeric: '0', keystrokes: ['0'] };
    }
    // 1. Check simple rational fractions first (small denominator <= 200 so sqrt(3)/2 never turns into 2521/2911!)
    const smallFr = floatToFracT11(val, 200, 1e-7);
    if (smallFr) {
      const latex = smallFr.toLatex();
      const plain = smallFr.toTerminatingDecimalOrFraction(4);
      return { latex, plainNumeric: plain, keystrokes: buildKeystrokes(latex) };
    }
    // 2. Exact multiples of pi (when allowed)
    if (allowPi) {
      const piFr = floatToFracT11(val / Math.PI, 360, 1e-7);
      if (piFr && !piFr.isZero()) {
        const neg = piFr.n < 0n ? '-' : '';
        const an = bigAbs(piFr.n);
        const numStr = an === 1n ? '\\pi' : `${an}\\pi`;
        const latex = piFr.d === 1n ? `${neg}${numStr}` : `${neg}\\frac{${numStr}}{${piFr.d}}`;
        return { latex, plainNumeric: '', keystrokes: buildKeystrokes(latex) };
      }
    }
    // 3. Exact simple radicals (sqrt(2), sqrt(3), sqrt(5), sqrt(6), sqrt(7)) BEFORE high-denominator rationals!
    if (allowRadical) {
      for (const rad of [2, 3, 5, 6, 7]) {
        const rFr = floatToFracT11(val / Math.sqrt(rad), 60, 1e-7);
        if (rFr && !rFr.isZero()) {
          const neg = rFr.n < 0n ? '-' : '';
          const an = bigAbs(rFr.n);
          const numStr = an === 1n ? `\\sqrt{${rad}}` : `${an}\\sqrt{${rad}}`;
          const latex = rFr.d === 1n ? `${neg}${numStr}` : `${neg}\\frac{${numStr}}{${rFr.d}}`;
          return { latex, plainNumeric: '', keystrokes: buildKeystrokes(latex) };
        }
      }
    }
    // 4. Higher-denominator exact fractions (up to 10000)
    const fr = floatToFracT11(val, 10000, 1e-7);
    if (fr) {
      const latex = fr.toLatex();
      const plain = fr.toTerminatingDecimalOrFraction(4);
      return { latex, plainNumeric: plain, keystrokes: buildKeystrokes(latex) };
    }
    const dec = roundHalfUpNumber(val, 4);
    return { latex: dec, plainNumeric: dec, keystrokes: buildKeystrokes(dec) };
  }

  function matchNumericChoice(choices, targetVal, tol = 1e-3) {
    if (!Array.isArray(choices) || !Number.isFinite(targetVal)) return -1;
    let bestIdx = -1, bestErr = Infinity;
    for (let i = 0; i < choices.length; i++) {
      const txt = String(choices[i].content || choices[i].latex || choices[i].text || '').trim();
      if (!txt || /không tồn tại|không có|vô cực|không lùi|không xác định|none of/i.test(txt)) continue;
      // Extract numeric expression from choice (strip $, \text{units}, leading x=/y=, and trailing Vietnamese/SI units!)
      const cleaned = normT11Latex(txt)
        .replace(/\\(?:text|mathrm|operatorname)\s*\{[^}]*\}/g, ' ')
        .replace(/\$/g, '')
        .replace(/^[a-zA-Z]\s*=\s*/, '')
        .replace(/\b(?:giây|phút|giờ|cm|mm|dm|km|m|kg|g|lít|ml|người|đồng|nghìn|triệu|tỉ|tuổi|học\s*sinh|điểm|vòng|cây|lần|năm|tháng|ngày|độ|rađian|rad)\b\.?/gi, '')
        .trim();
      const v = evalExprT11(cleaned, {});
      if (!Number.isFinite(v)) continue;
      const err = Math.abs(v - targetVal);
      const scale = Math.max(1, Math.abs(targetVal));
      if (err <= tol * scale && err < bestErr) {
        bestErr = err;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function buildAnswerPlan(val, { widgetType, choices = [], roundingDecimals = null, allowRadical = true, allowPi = false, steps = [] }) {
    if (widgetType === 'radio' && choices.length >= 2) {
      const idx = matchNumericChoice(choices, val, roundingDecimals !== null ? 0.02 : 1e-2);
      if (idx !== -1) {
        return { ok: true, action: 'radio', choiceIndex: idx, steps };
      }
      return null;
    }
    const fmt = formatExactNumberT11(val, { roundingDecimals, allowRadical, allowPi });
    if (!fmt) return null;
    return {
      ok: true,
      action: 'input',
      latex: fmt.latex,
      plainNumeric: fmt.plainNumeric,
      keystrokes: fmt.keystrokes,
      steps
    };
  }

  // =========================================================================
  // 3. Graph Alt-Text Geometry Parser (EN + VI Khan Academy Graphie Descriptions)
  // =========================================================================
  function parseWordNumber(raw) {
    if (raw === null || raw === undefined) return NaN;
    let s = String(raw).trim().toLowerCase()
      .replace(/^about\s+|^khoảng\s+/i, '')
      .replace(/,/g, '.');
    let neg = false;
    if (/^(?:negative|âm|minus|-)\s*/i.test(s)) {
      neg = true;
      s = s.replace(/^(?:negative|âm|minus|-)\s*/i, '');
    }
    const v = parseFloat(s);
    if (!Number.isFinite(v)) return NaN;
    return neg ? -v : v;
  }

  /**
   * Parses a single Khan Academy graph alt-text paragraph into structured geometry:
   * - openCircles: [{x, y, approx, justBelow, justAbove}]
   * - closedCircles: [{x, y}]
   * - vAsymptotes: [{x, leftDir, rightDir}] (+1 = +inf, -1 = -inf, 0 = unknown)
   * - hAsymptotes: [{y, side}] ('left'|'right'|'both')
   * - curves: array of point lists [{x, y, open, closed}]
   * - endLeft / endRight: { y, dir } ('up'|'down'|'const')
   */
  function parseSingleGraphAlt(altText) {
    const raw = String(altText || '').replace(/\s+/g, ' ').trim();
    const lc = raw.toLowerCase();
    const res = {
      raw,
      fnName: null,
      openCircles: [],
      closedCircles: [],
      vAsymptotes: [],
      hAsymptotes: [],
      curves: [],
      allPoints: [],
      endLeft: null,
      endRight: null
    };

    const nameM = raw.match(/(?:Function|Hàm(?:\s+số)?)\s+([a-zA-Z])\s+(?:is graphed|có đồ thị|được biểu diễn)/i);
    if (nameM) res.fnName = nameM[1];

    // Normalize Vietnamese & English negative numbers without ASCII \b bug on Unicode 'â'!
    // CRITICAL: Decimal comma in Vietnamese has NO space ("âm 3,2" -> "-3.2"), whereas coordinate comma has a space ("(âm 2, 4)" -> "(-2, 4)")!
    let norm = raw
      .replace(/(^|[^a-zA-ZÀ-ỹ])âm\s+(\d+),(\d+)/gi, '$1-$2.$3')
      .replace(/(^|[^a-zA-ZÀ-ỹ])âm\s+(\d+)/gi, '$1-$2')
      .replace(/\bnegative\s+(\d+(?:\.\d+)?)/gi, '-$1')
      .replace(/(\d+),(\d+)(?=\s*\)|\s+|$)/g, '$1.$2');

    // Helper to extract all (x, y) tuples in a clause
    function extractCoords(str) {
      const pts = [];
      const re = /\(\s*(?:about\s+|khoảng\s+)?(-?\d+(?:\.\d+)?)\s*,\s*(?:about\s+|khoảng\s+)?(-?\d+(?:\.\d+)?)\s*\)/gi;
      for (const m of str.matchAll(re)) {
        pts.push({ x: Number(m[1]), y: Number(m[2]), index: m.index });
      }
      return pts;
    }

    // Split into sentences
    const sentences = norm.split(/\.(?:\s+|$)/).map((s) => s.trim()).filter(Boolean);

    for (const sent of sentences) {
      const sl = sent.toLowerCase();

      // 1. Standalone closed circle sentence: "The closed circle is plotted at (0, -7)"
      if (/(?:closed circle|vòng tròn kín|đường tròn kín|chấm tròn đặc|điểm kín)/i.test(sl) &&
          !/^(?:the\s+)?(?:first|second|third)?\s*(?:curve|line|segment|đường cong|đoạn thẳng)/i.test(sl)) {
        for (const p of extractCoords(sent)) {
          res.closedCircles.push(p);
        }
        continue;
      }

      // 2. Open circles with coordinates or "open circle at x = -2, just below y = -6"
      for (const m of sent.matchAll(/(?:open circle|đường tròn mở|vòng tròn mở)\s+(?:at|tại)\s*\(\s*(?:about\s+|khoảng\s+)?(-?\d+(?:\.\d+)?)\s*,\s*(?:about\s+|khoảng\s+)?(-?\d+(?:\.\d+)?)\s*\)/gi)) {
        res.openCircles.push({ x: Number(m[1]), y: Number(m[2]) });
      }
      const openRelM = sent.match(/(?:open circle|đường tròn mở|vòng tròn mở)\s+(?:at|tại)\s*x\s*=\s*(-?\d+(?:\.\d+)?)\s*,?\s*(just below|just above|dưới một chút|trên một chút)?\s*y\s*=\s*(-?\d+(?:\.\d+)?)/i);
      if (openRelM) {
        const ox = Number(openRelM[1]);
        const oy = Number(openRelM[3]);
        const rel = (openRelM[2] || '').toLowerCase();
        res.openCircles.push({
          x: ox,
          y: oy,
          justBelow: /below|dưới/.test(rel),
          justAbove: /above|trên/.test(rel)
        });
      }

      // 3. Closed circles embedded inside curve description ("starts at a closed circle at (-5, 4)")
      for (const m of sent.matchAll(/(?:closed circle|vòng tròn kín|đường tròn kín)\s+(?:at|tại)\s*\(\s*(?:about\s+|khoảng\s+)?(-?\d+(?:\.\d+)?)\s*,\s*(?:about\s+|khoảng\s+)?(-?\d+(?:\.\d+)?)\s*\)/gi)) {
        res.closedCircles.push({ x: Number(m[1]), y: Number(m[2]) });
      }

      // 4. Vertical asymptote ("vertical asymptote at x = 1", "tiệm cận đứng tại x = -3")
      for (const m of sent.matchAll(/(?:vertical asymptote|tiệm cận đứng)\s+(?:at|tại)\s*x\s*=\s*(-?\d+(?:\.\d+)?)/gi)) {
        const ax = Number(m[1]);
        let va = res.vAsymptotes.find((v) => Math.abs(v.x - ax) < 1e-6);
        if (!va) { va = { x: ax, leftDir: 0, rightDir: 0 }; res.vAsymptotes.push(va); }
        const before = sent.slice(0, m.index).toLowerCase();
        const after = sent.slice(m.index).toLowerCase();
        // Approaching VA from LEFT: "... moves upward [anything] toward [a/the] vertical asymptote" -> +inf; downward -> -inf
        if (/(?:toward|về phía)\s+(?:a\s+|the\s+)?$/i.test(before)) {
          const lastDir = Array.from(before.matchAll(/(upward|downward|lên|xuống)/gi)).pop();
          if (lastDir) {
            va.leftDir = /upward|lên/i.test(lastDir[1]) ? 1 : -1;
          }
        }
        // Leaving VA to RIGHT: "... moves downward away from [a/the] vertical asymptote" -> starts at +inf!
        //                      "... moves upward away from [a/the] vertical asymptote" -> starts at -inf!
        if (/(?:away from|rời khỏi|ra xa)\s+(?:a\s+|the\s+)?$/i.test(before)) {
          const lastDir = Array.from(before.matchAll(/(upward|downward|lên|xuống)/gi)).pop();
          if (lastDir) {
            va.rightDir = /downward|xuống/i.test(lastDir[1]) ? 1 : -1;
          }
        }
        if (va.rightDir === 0 && /starts?\s+(?:near|from|at|bắt đầu)[^.]*$/i.test(before)) {
          if (/quadrant\s*[12]|above|moves\s+downward|di chuyển xuống/i.test(before + ' ' + after)) va.rightDir = 1;
          else if (/quadrant\s*[34]|below|moves\s+upward|di chuyển lên/i.test(before + ' ' + after)) va.rightDir = -1;
        }
      }

      // 5. Horizontal asymptote ("horizontal asymptote at y = 2", "tiệm cận ngang tại y = -1")
      for (const m of sent.matchAll(/(?:horizontal asymptote|tiệm cận ngang)\s+(?:at|tại)\s*y\s*=\s*(-?\d+(?:\.\d+)?)/gi)) {
        const ay = Number(m[1]);
        const isLeft = /starts?|left|trái|negative infinity|âm vô cực/i.test(sent.slice(0, m.index));
        const isRight = /ends?|toward|right|phải|positive infinity|dương vô cực/i.test(sent.slice(0, m.index));
        res.hAsymptotes.push({ y: ay, side: isLeft && !isRight ? 'left' : (isRight && !isLeft ? 'right' : 'both') });
      }

      // 6. Ordered points along a curve / line segment sentence
      const pts = extractCoords(sent);
      if (pts.length >= 1 && /(?:curve|line|segment|set|starts|moves|ends|đường cong|đoạn thẳng|bắt đầu|di chuyển|kết thúc)/i.test(sl)) {
        const tagged = pts.map((p) => {
          const prevClose = sent.lastIndexOf(')', p.index);
          const ctxStart = Math.max(prevClose === -1 ? 0 : prevClose + 1, p.index - 55);
          const ctx = sent.slice(ctxStart, p.index).toLowerCase();
          return {
            x: p.x,
            y: p.y,
            isOpen: /(?:open circle|đường tròn mở|vòng tròn mở)/.test(ctx),
            isClosed: /(?:closed circle|vòng tròn kín|đường tròn kín)/.test(ctx),
            isThrough: /\b(?:through|đi qua)\b/.test(ctx),
            isEnd: /(?:ends?\s+at|kết thúc\s+tại)/.test(ctx),
            isStart: /(?:starts?\s+at|bắt đầu\s+tại)/.test(ctx)
          };
        });
        res.curves.push(tagged);
        res.allPoints.push(...tagged);
      }
    }
    return res;
  }

  /**
   * Evaluates left limit, right limit, and point value f(a) from parsed graph alt-text geometry.
   */
  function queryGraphAtX(g, a) {
    // Check vertical asymptote at x = a
    const va = g.vAsymptotes.find((v) => Math.abs(v.x - a) < 1e-6);
    let leftLim = null;
    let rightLim = null;
    let fVal = null;

    if (va) {
      if (va.leftDir === 1) leftLim = Infinity;
      else if (va.leftDir === -1) leftLim = -Infinity;
      if (va.rightDir === 1) rightLim = Infinity;
      else if (va.rightDir === -1) rightLim = -Infinity;
    }

    // Closed circle explicitly gives f(a)
    const cc = g.closedCircles.find((c) => Math.abs(c.x - a) < 1e-6);
    if (cc) fVal = cc.y;

    // Inspect every curve piece
    for (const curve of (g.curves || [])) {
      // Exact point in curve at x == a
      for (let i = 0; i < curve.length; i++) {
        const pt = curve[i];
        if (Math.abs(pt.x - a) < 1e-6) {
          const hasLeft = i > 0 && curve[i - 1].x < a - 1e-6;
          const hasRight = i < curve.length - 1 && curve[i + 1].x > a + 1e-6;
          if (pt.isThrough || (hasLeft && hasRight)) {
            if (leftLim === null) leftLim = pt.y;
            if (rightLim === null) rightLim = pt.y;
          } else if (i === 0 && hasRight) {
            if (rightLim === null) rightLim = pt.y;
          } else if (i === curve.length - 1 && hasLeft) {
            if (leftLim === null) leftLim = pt.y;
          } else if (curve.length === 1) {
            if (pt.isEnd && !pt.isStart) {
              if (leftLim === null) leftLim = pt.y;
            } else if (pt.isStart && !pt.isEnd) {
              if (rightLim === null) rightLim = pt.y;
            } else {
              if (leftLim === null) leftLim = pt.y;
              if (rightLim === null) rightLim = pt.y;
            }
          }
          if (!pt.isOpen && fVal === null) fVal = pt.y;
        }
      }
      // Segment interpolation across x = a (strictly inside [p_i.x, p_{i+1}.x])
      for (let i = 0; i < curve.length - 1; i++) {
        const p1 = curve[i], p2 = curve[i + 1];
        if (p1.x < a - 1e-6 && p2.x > a + 1e-6) {
          const t = (a - p1.x) / (p2.x - p1.x);
          const yInterp = p1.y + t * (p2.y - p1.y);
          if (leftLim === null) leftLim = yInterp;
          if (rightLim === null) rightLim = yInterp;
          if (fVal === null) fVal = yInterp;
        }
      }
    }

    // Fallback: openCircles when curve had no explicit endpoint coordinates (e.g. "starts in quadrant 2 and moves downward to an open circle at (a, y) ... moves upward")
    const matchingOpens = g.openCircles.filter((c) => Math.abs(c.x - a) < 1e-6);
    if (matchingOpens.length === 1 && leftLim === null && rightLim === null) {
      const oc = matchingOpens[0];
      const yVal = oc.justBelow ? oc.y - 0.3 : (oc.justAbove ? oc.y + 0.3 : oc.y);
      // If vertical asymptote already set one side, set the other
      if (va) {
        if (leftLim === null) leftLim = yVal;
        if (rightLim === null) rightLim = yVal;
      } else {
        leftLim = yVal;
        rightLim = yVal;
      }
    } else if (matchingOpens.length === 2) {
      // Two open circles at x = a: first is left limit, second is right limit!
      if (leftLim === null) leftLim = matchingOpens[0].y;
      if (rightLim === null) rightLim = matchingOpens[1].y;
    } else if (matchingOpens.length === 1) {
      const oc = matchingOpens[0];
      const yVal = oc.justBelow ? oc.y - 0.3 : (oc.justAbove ? oc.y + 0.3 : oc.y);
      if (leftLim === null && !va) leftLim = yVal;
      if (rightLim === null && !va) rightLim = yVal;
    }

    return { leftLim, rightLim, fVal, va, matchingOpens };
  }

  function extractAllGraphAltsFromQuestion(rawContent, graphAlts = []) {
    const out = [];
    const seen = new Set();
    for (const m of String(rawContent || '').matchAll(/!\[([^\]]{15,})\]\([^)]+\)/g)) {
      const t = m[1].trim();
      if (!seen.has(t)) { seen.add(t); out.push(t); }
    }
    for (const a of graphAlts || []) {
      const t = String(a || '').trim();
      if (t.length >= 15 && !seen.has(t)) { seen.add(t); out.push(t); }
    }
    return out;
  }

  // =========================================================================
  // 4. CHAPTER 1 SOLVER — Lượng giác & Phương trình lượng giác (8 exercises)
  // =========================================================================
  function solveCh1Trigonometry(rawContent, choices, multipleSelect, slug, widgetType, info) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();

    // 1.1 Degrees <-> Radians (`degrees_to_radians`)
    if (slug === 'degrees_to_radians' || (/đổi góc.*(?:sang rađian|sang độ)|rađian.*sang độ/i.test(lc))) {
      const F = getFracClass();
      const degM = norm.match(/([+-]?\d+(?:\.\d+)?)\s*(?:\^\s*\{?\s*\\circ\s*\}?|\\degree|°)/);
      if (degM && /sang\s*rađian|to\s*radian/i.test(lc)) {
        const degFrac = parseFracLatex(degM[1]);
        if (degFrac) {
          const radCoef = degFrac.div(new F(180, 1));
          const neg = radCoef.n < 0n ? '-' : '';
          const an = bigAbs(radCoef.n);
          const numStr = an === 1n ? '\\pi' : `${an}\\pi`;
          const latex = radCoef.isZero() ? '0' : (radCoef.d === 1n ? `${neg}${numStr}` : `${neg}\\frac{${numStr}}{${radCoef.d}}`);
          const steps = [
            `Áp dụng công thức đổi độ sang rađian: $\\text{rad} = \\text{độ} \\cdot \\frac{\\pi}{180}$.`,
            `$\\theta = ${degM[1]}^\\circ \\cdot \\frac{\\pi}{180^\\circ} = ${latex}$ rađian.`
          ];
          if (widgetType === 'radio') {
            return buildAnswerPlan(radCoef.toNumber() * Math.PI, { widgetType, choices, allowPi: true, steps });
          }
          return { ok: true, action: 'input', latex, plainNumeric: '', keystrokes: buildKeystrokes(latex), steps };
        }
      }
      if (/sang\s*độ|to\s*degree/i.test(lc)) {
        const mathBlocks = extractMathBlocks(norm);
        for (const mb of mathBlocks) {
          if (!mb.includes('\\pi')) continue;
          const rhs = mb.includes('=') ? mb.split('=').pop().trim() : mb;
          const radVal = evalExprT11(rhs, {});
          if (Number.isFinite(radVal)) {
            const degVal = (radVal * 180) / Math.PI;
            const steps = [
              `Áp dụng công thức đổi rađian sang độ: $\\text{độ} = \\text{rad} \\cdot \\frac{180^\\circ}{\\pi}$.`,
              `$\\theta = (${rhs}) \\cdot \\frac{180^\\circ}{\\pi} = ${roundHalfUpNumber(degVal, 4)}^\\circ$.`
            ];
            return buildAnswerPlan(degVal, { widgetType, choices, steps });
          }
        }
      }
    }

    // 1.2 Unit Circle (`unit-circle`, `unit-circle-with-radians`, `label-image`, 3-point, 2-input coordinates)
    const gdUnit =
      (info.graphieData?.isVectorGraph ? info.graphieData : null) ||
      info.vectorGraph ||
      (Array.isArray(info.vectorGraphs) && info.vectorGraphs[0]) ||
      info.graphieData ||
      null;
    const liMeta = info.labelImage || null;

    // 1.2a Perseus `label-image` Unit Circle (Note #41: click each dot -> choose angle; works BOTH with `qObj.choices` AND DOM-only fallback!)
    if (widgetType === 'label_image' || (liMeta && Array.isArray(liMeta.markers) && liMeta.markers.length > 0)) {
      const vgLi = liMeta?.vectorGraph || (gdUnit?.isVectorGraph ? gdUnit : null);
      const liChoices = Array.isArray(liMeta?.choices) ? liMeta.choices : [];
      if (liMeta && liMeta.markers.length > 0) {
        const parsedChoiceAngles = liChoices.map((ch, idx) => {
          const rad = evalExprT11(normT11Latex(ch).replace(/\$/g, ''), {});
          return { idx, raw: ch, rad };
        }).filter((c) => Number.isFinite(c.rad));

        const selections = [];
        const steps = ['Xác định góc lượng giác của từng điểm trên đường tròn đơn vị từ tọa độ vector:'];
        const rng = vgLi?.range || [[-1.3, 1.5167], [-1.3, 1.5167]];
        const [xMin, xMax] = rng[0];
        const [yMin, yMax] = rng[1];

        for (const mk of liMeta.markers) {
          let angRad = NaN;
          // Priority 1: If marker label explicitly names a point ("Điểm A.") and VectorGraph parsed A/B/C!
          const ptNameM = String(mk.label || '').match(/điểm\s*([A-Z])\b|\b([A-Z])\s*\.?$/i);
          const ptKey = ptNameM ? (ptNameM[1] || ptNameM[2]).toUpperCase() : '';
          if (ptKey && vgLi?.unitCircle?.points?.[ptKey]) {
            angRad = vgLi.unitCircle.points[ptKey].angleRad;
          }
          // Priority 2: Map marker percentage (x%, y%) via exact SVG math range `vgLi.range` -> snap to nearest unitCircle point if present!
          if (!Number.isFinite(angRad)) {
            const mx = xMin + (mk.x / 100) * (xMax - xMin);
            const my = yMax - (mk.y / 100) * (yMax - yMin);
            if (vgLi?.unitCircle?.points && Object.keys(vgLi.unitCircle.points).length > 0) {
              let bestPt = null, bestD = Infinity;
              for (const pt of Object.values(vgLi.unitCircle.points)) {
                const d = Math.hypot(pt.x - mx, pt.y - my);
                if (d < bestD && d < 0.35) { bestD = d; bestPt = pt; }
              }
              if (bestPt) angRad = bestPt.angleRad;
            }
            if (!Number.isFinite(angRad)) {
              angRad = (Math.atan2(my, mx) + 2 * Math.PI) % (2 * Math.PI);
            }
          }
          const angDeg = (((angRad * 180) / Math.PI) % 360 + 360) % 360;
          let best = null, bestDiff = Infinity;
          for (const ch of parsedChoiceAngles) {
            const diff = Math.abs(Math.sin((ch.rad - angRad) / 2));
            if (diff < bestDiff) { bestDiff = diff; best = ch; }
          }
          if (best && bestDiff < 0.08) {
            selections.push({
              markerIndex: mk.index,
              choiceIndex: best.idx,
              choiceText: best.raw,
              targetAngleRad: angRad,
              targetAngleDeg: Number(angDeg.toFixed(2))
            });
            steps.push(`Điểm #${mk.index + 1} (góc $\\approx ${roundHalfUpNumber(angDeg, 1)}^\\circ$) → ${best.raw}.`);
          } else if (parsedChoiceAngles.length === 0 && Number.isFinite(angRad)) {
            // DOM-only mode (no qObj.choices): `fillLabelImageWidget` opens live listbox & matches exact option by `targetAngleRad`!
            selections.push({
              markerIndex: mk.index,
              choiceIndex: -1,
              choiceText: `${Math.round(angDeg)}°`,
              targetAngleRad: angRad,
              targetAngleDeg: Number(angDeg.toFixed(2))
            });
            steps.push(`Điểm #${mk.index + 1}: góc mục tiêu $\\approx ${roundHalfUpNumber(angDeg, 1)}^\\circ$.`);
          }
        }
        if (selections.length === liMeta.markers.length) {
          return { ok: true, action: 'label_image', selections, steps };
        }
      }
    }

    // 1.2b Unit Circle 2-input Coordinates of point A (Note #42: "Tìm toạ độ của điểm A. ( [___] ; [___] )")
    if (/to[ạa]\s*độ\s*của\s*điểm/i.test(lc) && /đường tròn (?:đơn vị|lượng giác)/i.test(lc) &&
        (widgetType === 'multi_widget' || (info.inputCount || 0) >= 2 || /\(\s*\[\[☃/.test(norm))) {
      const ptM = rawContent.match(/điểm\s*\$?([A-Z])\$?/);
      const ptName = ptM ? ptM[1] : 'A';
      const ucPt = gdUnit?.unitCircle?.points?.[ptName] || gdUnit?.unitCircle?.points?.A || gdUnit?.pointCoords?.[ptName] || gdUnit?.pointCoords?.A;
      let angRad = null;
      if (gdUnit?.unitCircle?.angleLabels?.length === 1) {
        const parsedAng = evalExprT11(normT11Latex(gdUnit.unitCircle.angleLabels[0].raw), {});
        if (Number.isFinite(parsedAng)) angRad = parsedAng;
      }
      if (angRad === null && ucPt) {
        angRad = Number.isFinite(ucPt.angleRad) ? ucPt.angleRad : ((ucPt.angleDeg * Math.PI) / 180);
      }
      if (angRad !== null && Number.isFinite(angRad)) {
        const cx = Math.cos(angRad), sy = Math.sin(angRad);
        const fmtCoord = (v) => {
          if (Math.abs(v) < 1e-4) return '0';
          if (Math.abs(v - 1) < 1e-4) return '1';
          if (Math.abs(v + 1) < 1e-4) return '-1';
          if (Math.abs(v - 0.5) < 1e-4) return '0.5';
          if (Math.abs(v + 0.5) < 1e-4) return '-0.5';
          return roundHalfUpNumber(v, detectRoundingDecimals(rawContent) ?? 2);
        };
        const sx = fmtCoord(cx), syStr = fmtCoord(sy);
        return {
          ok: true,
          action: 'multi_widget',
          inputs: [sx, syStr],
          expressions: [
            { latex: sx, keystrokes: buildKeystrokes(sx) },
            { latex: syStr, keystrokes: buildKeystrokes(syStr) }
          ],
          steps: [
            `Trên đường tròn lượng giác, điểm $${ptName}$ ứng với góc $\\theta \\approx ${roundHalfUpNumber((angRad * 180) / Math.PI, 1)}^\\circ$.`,
            `Hoành độ $x = \\cos\\theta \\approx ${sx}$, tung độ $y = \\sin\\theta \\approx ${syStr}$.`
          ]
        };
      }
    }

    // 1.2c Unit Circle 3-Point Lookup (Notes #39, #53, #55: "Hoành độ hoặc tung độ nào dưới đây có giá trị bằng \cos(3\pi/4)?")
    if (choices.length >= 2 && /đường tròn (?:đơn vị|lượng giác)/i.test(lc) &&
        choices.some((c) => /(?:hoành độ|tung độ).*điểm\s*\$?[A-Z]\$?/i.test(c.content || c.text || ''))) {
      const targetTrigM = norm.match(/\\(sin|cos)\s*([^\s?$.,]+(?:\s*\\degree|\^\s*\{?\s*\\circ\s*\}?)?)/);
      const ptsMap = gdUnit?.unitCircle?.points || gdUnit?.pointCoords || null;
      if (targetTrigM && ptsMap && Object.keys(ptsMap).length >= 1) {
        const fnWant = targetTrigM[1];
        const argRaw = targetTrigM[2].replace(/\$/g, '').trim();
        const targetRad = evalExprT11(argRaw, {});
        const targetVal = Number.isFinite(targetRad) ? (fnWant === 'cos' ? Math.cos(targetRad) : Math.sin(targetRad)) : NaN;
        if (Number.isFinite(targetVal)) {
          let bestIdx = -1, bestScore = Infinity;
          for (let i = 0; i < choices.length; i++) {
            const ct = String(choices[i].content || choices[i].text || '');
            const isX = /hoành độ|\$x\$/i.test(ct);
            const isY = /tung độ|\$y\$/i.test(ct);
            const pm = ct.match(/điểm\s*\$?([A-Z])\$?/i);
            if (!pm || (!isX && !isY)) continue;
            const pt = ptsMap[pm[1].toUpperCase()];
            if (!pt) continue;
            const ptRad = Number.isFinite(pt.angleRad) ? pt.angleRad : ((pt.angleDeg * Math.PI) / 180);
            const ptX = Number.isFinite(pt.x) ? pt.x : Math.cos(ptRad);
            const ptY = Number.isFinite(pt.y) ? pt.y : Math.sin(ptRad);
            const coordVal = isX ? ptX : ptY;
            const valErr = Math.abs(coordVal - targetVal);
            // Prefer exact matching angle & matching axis (x for cos, y for sin) when values tie!
            const angErr = Math.abs(Math.sin((ptRad - targetRad) / 2));
            const axisBonus = ((fnWant === 'cos' && isX) || (fnWant === 'sin' && isY)) ? 0 : 0.005;
            const score = valErr + angErr * 0.02 + axisBonus;
            if (valErr < 0.06 && score < bestScore) {
              bestScore = score;
              bestIdx = i;
            }
          }
          if (bestIdx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: bestIdx,
              steps: [
                `Tính giá trị mục tiêu: $\\${fnWant}(${argRaw}) \\approx ${roundHalfUpNumber(targetVal, 4)}$ (góc $\\approx ${roundHalfUpNumber((((targetRad * 180) / Math.PI) % 360 + 360) % 360, 1)}^\\circ$).`,
                `Đối chiếu tọa độ các điểm trên đường tròn đơn vị → chọn ${choices[bestIdx].content}.`
              ]
            };
          }
        }
      }
    }

    // 1.2d Unit Circle 1-Point Lookup (Notes #52, #54: "Hoành độ x / Tung độ y của điểm A là bao nhiêu?")
    if (slug === 'unit-circle' || slug === 'unit-circle-with-radians' || slug === 'unit-circle-definition-of-trig-functions' ||
        ((/hoành độ|tung độ/i.test(lc)) && /đường tròn (?:đơn vị|lượng giác)|điểm\s*\$?[a-z]\$?/i.test(lc) && choices.some((c) => /\\(?:sin|cos)/.test(c.content || '')))) {
      const wantCos = /hoành độ|\bx\b/i.test(lc) && !/tung độ|\by\b/i.test(lc);
      const wantSin = /tung độ|\by\b/i.test(lc);
      let targetAngleDeg = null;

      // Priority 1: Exact vector coordinates of point A from Graphie SVG!
      // (MUST come BEFORE angleLabels, because a diagram can show a 50° reference arc from (-1,0) while point A is at 230°!)
      if (gdUnit?.unitCircle?.points || gdUnit?.pointCoords || gdUnit?.unitCircle?.thetaPoint) {
        const ptM = rawContent.match(/điểm\s*\$?([A-Z])\$?/);
        const ptName = ptM ? ptM[1] : 'A';
        const pt = gdUnit?.unitCircle?.points?.[ptName] || gdUnit?.unitCircle?.points?.A || gdUnit?.pointCoords?.[ptName] || gdUnit?.pointCoords?.A || gdUnit?.unitCircle?.thetaPoint;
        if (pt && Number.isFinite(pt.angleDeg)) {
          targetAngleDeg = ((pt.angleDeg % 360) + 360) % 360;
        }
      }
      // Priority 2: Fallback to single angle label printed directly on the Graphie unit circle when no point coordinates exist
      if (targetAngleDeg === null && gdUnit?.unitCircle?.angleLabels?.length === 1) {
        const parsedRad = evalExprT11(normT11Latex(gdUnit.unitCircle.angleLabels[0].raw), {});
        if (Number.isFinite(parsedRad)) {
          targetAngleDeg = (((parsedRad * 180) / Math.PI) % 360 + 360) % 360;
        }
      }
      if (targetAngleDeg === null) {
        // Priority 3: Check graphAlts AND question text for angle or point description
        const altStr = [(info.graphAlts || []).join(' '), norm].join(' ');
        const angDegM = altStr.match(/(-?\d+)\s*(?:degrees?|°|độ)/i);
        if (angDegM) targetAngleDeg = ((Number(angDegM[1]) % 360) + 360) % 360;
        else if (/positive\s+x[- ]axis|trục hoành dương|vị trí\s*(?:ba|3)\s*giờ|\(\s*1\s*[,;]\s*0\s*\)/i.test(altStr)) targetAngleDeg = 0;
        else if (/positive\s+y[- ]axis|trục tung dương|vị trí\s*(?:mười hai|12)\s*giờ|\(\s*0\s*[,;]\s*1\s*\)/i.test(altStr)) targetAngleDeg = 90;
        else if (/negative\s+x[- ]axis|trục hoành âm|vị trí\s*(?:chín|9)\s*giờ|\(\s*-1\s*[,;]\s*0\s*\)/i.test(altStr)) targetAngleDeg = 180;
        else if (/negative\s+y[- ]axis|trục tung âm|vị trí\s*(?:sáu|6)\s*giờ|\(\s*0\s*[,;]\s*-1\s*\)/i.test(altStr)) targetAngleDeg = 270;
      }

      if (targetAngleDeg !== null && choices.length >= 2) {
        const fnWant = wantCos ? 'cos' : (wantSin ? 'sin' : 'cos');
        const targetRad = (targetAngleDeg * Math.PI) / 180;
        let matchedIdx = -1, bestDiff = Infinity;
        for (let i = 0; i < choices.length; i++) {
          const chNorm = normT11Latex(choices[i].content || choices[i].latex || '');
          const fm = chNorm.match(/\\(sin|cos)\s*(.+)$/);
          if (!fm || fm[1] !== fnWant) continue;
          const argRaw = fm[2].replace(/\$/g, '').trim();
          const argVal = evalExprT11(argRaw, {});
          if (!Number.isFinite(argVal)) continue;
          const diff = Math.abs(Math.sin((argVal - targetRad) / 2));
          if (diff < 0.03 && diff < bestDiff) { bestDiff = diff; matchedIdx = i; }
        }
        if (matchedIdx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: matchedIdx,
            steps: [
              `Trên đường tròn đơn vị, điểm tương ứng với góc ${roundHalfUpNumber(targetAngleDeg, 2)}° có tọa độ $(\\cos ${roundHalfUpNumber(targetAngleDeg, 2)}^\\circ; \\sin ${roundHalfUpNumber(targetAngleDeg, 2)}^\\circ)$.`,
              `${wantCos ? 'Hoành độ $x$' : 'Tung độ $y$'} chính là $\\${fnWant}$ của góc đó → ${choices[matchedIdx].content}.`
            ]
          };
        }
      }
    }

    // 1.3 Trig Identities from Reflections & Rotations (`trig-identities-from-reflections-and-rotations`)
    // 1.3a Numeric Table Variant (Notes #38, #49, #50, #51: given unit circle with theta -> compute table of 2 trig expressions!)
    if ((slug === 'trig-identities-from-reflections-and-rotations' || /đường tròn đơn vị/i.test(lc)) &&
        /\\(?:sin|cos|tan|cot)\s*\([^)]*\\theta/i.test(norm) &&
        (widgetType === 'multi_widget' || widgetType === 'numeric' || (info.inputCount || 0) >= 2 || /\|\s*\[\[☃/.test(norm))) {
      let cosT = NaN, sinT = NaN, tanT = NaN;
      // 1. Inline explicit tan(theta) = y / x (Note #50: `\tan\theta = \frac{-0.99}{0.1} = -9.9`)
      const tanFracM = norm.match(/\\tan\s*\\theta\s*=\s*\\frac\s*\{\s*([+-]?\d+(?:\.\d+)?)\s*\}\s*\{\s*([+-]?\d+(?:\.\d+)?)\s*\}/);
      if (tanFracM) {
        sinT = Number(tanFracM[1]);
        cosT = Number(tanFracM[2]);
        tanT = sinT / cosT;
      }
      // 2. Exact coordinate label `(x, y)` or vector `thetaPoint` on Graphie unit circle!
      if (!Number.isFinite(cosT) && gdUnit?.unitCircle?.coordLabels?.length) {
        cosT = gdUnit.unitCircle.coordLabels[0].x;
        sinT = gdUnit.unitCircle.coordLabels[0].y;
      }
      if (!Number.isFinite(cosT) && gdUnit?.unitCircle?.thetaPoint) {
        cosT = gdUnit.unitCircle.thetaPoint.x;
        sinT = gdUnit.unitCircle.thetaPoint.y;
      }
      // 3. Fallback: `(x, y)` in graphAlts
      if (!Number.isFinite(cosT) && info.graphAlts?.length) {
        const pm = info.graphAlts.join(' ').replace(/,/g, '.').match(/\(\s*([+-]?0?\.\d+|[+-]?1(?:\.0+)?)\s*[;,]\s*([+-]?0?\.\d+|[+-]?1(?:\.0+)?)\s*\)/);
        if (pm) { cosT = Number(pm[1]); sinT = Number(pm[2]); }
      }

      if (Number.isFinite(cosT) && Number.isFinite(sinT)) {
        const thetaRad = Math.atan2(sinT, cosT);
        if (!Number.isFinite(tanT) && Math.abs(cosT) > 1e-6) tanT = sinT / cosT;
        const roundDec = detectRoundingDecimals(rawContent) ?? 2;

        // Extract every table row trig expression `\sin(...\theta...)`, `\cos(...)`, `\tan(...)`
        const rowExprs = [];
        for (const m of norm.matchAll(/\$\s*(\\(?:sin|cos|tan|cot)\s*\([^$]*?\\theta[^$]*?\))\s*\$\s*\|/g)) {
          rowExprs.push(m[1].trim());
        }
        if (rowExprs.length === 0) {
          for (const m of norm.matchAll(/(\\(?:sin|cos|tan|cot)\s*\([^)$\n]*?\\theta[^)$\n]*?\))/g)) {
            if (!rowExprs.includes(m[1].trim())) rowExprs.push(m[1].trim());
          }
        }
        if (rowExprs.length >= 1) {
          const vals = [];
          const steps = [`Từ đường tròn đơn vị ta có $\\cos\\theta \\approx ${roundHalfUpNumber(cosT, 2)}$, $\\sin\\theta \\approx ${roundHalfUpNumber(sinT, 2)}$.`];
          for (const ex of rowExprs) {
            const v = evalExprT11(ex.replace(/\\theta/g, 'q'), { q: thetaRad });
            if (!Number.isFinite(v)) { vals.length = 0; break; }
            const rounded = roundHalfUpNumber(v, roundDec);
            vals.push(rounded);
            steps.push(`$${ex} \\approx ${rounded}$.`);
          }
          if (vals.length >= 2) {
            return {
              ok: true,
              action: 'multi_widget',
              inputs: vals,
              expressions: vals.map((v) => ({ latex: v, keystrokes: buildKeystrokes(v) })),
              steps
            };
          } else if (vals.length === 1) {
            return {
              ok: true,
              action: 'input',
              latex: vals[0],
              plainNumeric: vals[0],
              keystrokes: buildKeystrokes(vals[0]),
              steps
            };
          }
        }
      }
    }

    // 1.3b Radio Equivalent/Opposite Identities Variant
    if (slug === 'trig-identities-from-reflections-and-rotations' ||
        (/đường tròn đơn vị/.test(lc) && /(?:giá trị đối|bằng với|tương đương|cùng giá trị)/i.test(lc) && /\\(?:sin|cos|tan)/.test(norm))) {
      const targetM = norm.match(/\\(sin|cos|tan|cot)\s*\(?\\?(theta|alpha|beta|x)\)?/i);
      if (targetM && choices.length >= 2) {
        const isOpposite = /giá trị\s*\*?\*?đối|số đối|opposite|ngược dấu/i.test(lc);
        const fnName = targetM[1];
        const vName = targetM[2];
        const testAngles = [0.37, 1.19, 2.08];
        const matched = [];
        for (let i = 0; i < choices.length; i++) {
          const cLatex = normT11Latex(choices[i].content || choices[i].latex || '')
            .replace(/\$/g, '')
            .replace(/\\theta/g, 'q')
            .replace(/\\alpha/g, 'q')
            .replace(/\\beta/g, 'q');
          let okAll = true;
          for (const th of testAngles) {
            const targetVal = evalExprT11(`\\${fnName}(q)`, { q: th }) * (isOpposite ? -1 : 1);
            const chVal = evalExprT11(cLatex, { q: th, [vName]: th });
            if (!Number.isFinite(chVal) || Math.abs(chVal - targetVal) > 1e-5) { okAll = false; break; }
          }
          if (okAll) matched.push(i);
        }
        if (matched.length > 0) {
          const steps = [
            `Cần tìm biểu thức có giá trị ${isOpposite ? 'ĐỐI với' : 'BẰNG'} $\\${fnName}(\\${vName})$ với mọi góc $\\${vName}$.`,
            `Kiểm chứng bằng tính chất đối xứng/chu kỳ trên đường tròn đơn vị → chọn đáp án: ${matched.map((i) => choices[i].content).join(', ')}.`
          ];
          return multipleSelect
            ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps }
            : { ok: true, action: 'radio', choiceIndex: matched[0], steps };
        }
      }
    }

    // 1.4 Special Trig Values (`trig-values-of-6-4-and-3`, `trigonometric-functions-of-special-angles`, `special-trig-values`)
    if (slug === 'trig-values-of-6-4-and-3' || slug === 'trigonometric-functions-of-special-angles' || slug === 'special-trig-values' ||
        (/tìm các giá trị lượng giác|(?:tính|tìm)[^.\n]*\\(?:sin|cos|tan|cot|sec|csc)/i.test(lc) && !/phương trình|nghiệm|\\lim|'/.test(lc))) {
      // Find every `trig(...) = [[☃ expression ...]]` or standalone `trig(...)` before widget
      const trigTargets = [];
      const widgetRe = /\$([^$]*\\(?:sin|cos|tan|cot|sec|csc)[^$]*?)=?\s*\$\s*=?\s*\[\[☃\s*(?:expression|numeric-input|input-number)\s*\d+\]\]/g;
      for (const m of norm.matchAll(widgetRe)) {
        const expr = m[1].replace(/=\s*$/, '').trim();
        trigTargets.push(expr);
      }
      if (trigTargets.length === 0) {
        const singleM = norm.match(/\\(?:sin|cos|tan|cot|sec|csc)\s*(?:\([^)]+\)|\{[^}]+\}|-?\d+\s*(?:\^\s*\{?\s*\\circ\s*\}?|°)|-?\\frac\{[^}]+\}\{[^}]+\})/);
        if (singleM) trigTargets.push(singleM[0]);
      }

      if (trigTargets.length > 0) {
        const results = [];
        const steps = [];
        let allValid = true;
        for (const expr of trigTargets) {
          const val = evalExprT11(expr, {});
          if (!Number.isFinite(val)) { allValid = false; break; }
          const fmt = formatExactNumberT11(val, { allowRadical: true });
          if (!fmt) { allValid = false; break; }
          results.push(fmt);
          steps.push(`Tính giá trị lượng giác góc đặc biệt: $${expr} = ${fmt.latex}$.`);
        }
        if (allValid && results.length >= 2) {
          return {
            ok: true,
            action: 'multi_widget',
            inputs: results.map((r) => r.latex),
            expressions: results.map((r) => ({ latex: r.latex, keystrokes: r.keystrokes })),
            steps
          };
        }
        if (allValid && results.length === 1) {
          if (widgetType === 'radio') {
            return buildAnswerPlan(evalExprT11(trigTargets[0], {}), { widgetType, choices, allowRadical: true, steps });
          }
          return {
            ok: true,
            action: 'input',
            latex: results[0].latex,
            plainNumeric: results[0].plainNumeric,
            keystrokes: results[0].keystrokes,
            steps
          };
        }
      }
    }

    // 1.5 Basic & Advanced Sinusoidal Equations (`solve-basic-sinusoidal-equations`, `solve-advanced-sinusoidal-equations`)
    if (slug === 'solve-basic-sinusoidal-equations' || slug === 'solve-advanced-sinusoidal-equations' ||
        (/(?:giải phương trình|toàn bộ các nghiệm|lỗi sai của).*(?:\\sin|\\cos)/i.test(lc)) ||
        (/\\(?:sin|cos)\s*[^=]*=/.test(norm) && /lỗi sai|biểu diễn toàn bộ các nghiệm|phương trình/i.test(lc))) {
      // Variant A: Error-analysis question ("Lỗi sai của ... là gì?")
      if (/lỗi sai|mắc một lỗi|sai ở đâu/i.test(lc) && choices.length >= 2) {
        return solveSinusoidalErrorAnalysis(norm, choices);
      }

      // Variant B: Solve A*trig(B*x + C) + D = E (EXACT Analytical + Degree/Radian + Multi-Select Support!)
      const mathBlocks = extractMathBlocks(norm);
      const eqBlock = mathBlocks.find((b) => /\\(?:sin|cos|tan)/.test(b) && b.includes('=') && !/\\begin\{/.test(b));
      if (eqBlock) {
        const [lhsStr, rhsStr] = eqBlock.split('=').map((p) => p.trim());
        const varM = eqBlock.match(/(?:\\(?:sin|cos|tan)\s*(?:\([^)]*?)?)([xtyz]|\\theta)/);
        const vName = (varM && varM[1] === '\\theta') ? 'q' : ((varM && varM[1]) || 'x');
        const lhsClean = lhsStr.replace(/\\theta/g, 'q');
        const rhsClean = rhsStr.replace(/\\theta/g, 'q');
        const diffFn = (x) => evalExprT11(`(${lhsClean}) - (${rhsClean})`, { [vName]: x });

        if (widgetType === 'radio' && choices.length >= 2) {
          const inDegrees =
            /dạng\s*\*?\s*độ\*?|đơn vị\s*\*?\s*độ|in\s+degrees/i.test(lc) ||
            choices.some((c) => /\\degree|\^\s*\{?\s*\\circ\s*\}?|°/.test(String(c.content || c.latex || '')));
          const fullTurn = inDegrees ? 360 : 2 * Math.PI;
          const unitScale = inDegrees ? 180 / Math.PI : 1;

          // Step 1: Try exact analytical extraction of A*trig(B*x + C) + D = E
          let period = fullTurn;
          let periodRoots = [];
          const anaM = eqBlock.match(
            /^\s*([+-]?\s*(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})?)?\s*(?:\\cdot|\*)?\s*\\(sin|cos)\s*(?:\(\s*([^)]+)\s*\)|([+-]?\s*(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})?\s*(?:\\cdot|\*)?\s*(?:[xtyz]|\\theta)))\s*([+-][\s\S]+?)?\s*=\s*([\s\S]+)$/
          );
          if (anaM) {
            const rawA = (anaM[1] || '').replace(/\s+/g, '');
            const A = !rawA || rawA === '+' ? 1 : rawA === '-' ? -1 : evalExprT11(rawA, {});
            const trigFn = anaM[2];
            const innerStr = (anaM[3] || anaM[4] || '').replace(/\\theta/g, 'q').trim();
            const D = anaM[5] ? evalExprT11(anaM[5], {}) : 0;
            const E = evalExprT11(anaM[6], {});
            const innerAst = parseLatexToAST(innerStr);
            const c0 = evalAST(innerAst, { [vName]: 0 });
            const c1 = evalAST(innerAst, { [vName]: 1 });
            const B = Number.isFinite(c0) && Number.isFinite(c1) ? c1 - c0 : NaN;
            const C = c0;
            if (Number.isFinite(A) && Math.abs(A) > 1e-9 && Number.isFinite(B) && Math.abs(B) > 1e-9 && Number.isFinite(D) && Number.isFinite(E)) {
              const rhsRatio = (E - D) / A;
              if (Math.abs(rhsRatio) <= 1 + 1e-6) {
                const clamped = Math.max(-1, Math.min(1, rhsRatio));
                const u1 = (trigFn === 'sin' ? Math.asin(clamped) : Math.acos(clamped)) * unitScale;
                const u2 = trigFn === 'sin' ? (fullTurn / 2 - u1) : (-u1);
                // Convert C into the target angle unit if inner expression used radians (e.g. \pi) while output is degrees
                const CUnit = inDegrees && /\\pi/.test(innerStr) ? C * unitScale : C;
                period = fullTurn / Math.abs(B);
                const normMod = (v) => ((v % period) + period) % period;
                const r1 = normMod((u1 - CUnit) / B);
                const r2 = normMod((u2 - CUnit) / B);
                periodRoots.push(r1);
                const d12 = Math.abs(r1 - r2);
                if (Math.min(d12, period - d12) > 1e-3) periodRoots.push(r2);
              }
            }
          }

          // Step 2: Numerical fallback (works in both degrees & radians!) if equation had non-standard form
          if (periodRoots.length === 0) {
            const freqM = eqBlock.match(/\\(?:sin|cos)\s*\(?\s*([+-]?\d+(?:\.\d+)?)\s*(?:\\frac\{[^}]+\}\{[^}]+\})?\s*[xtyz]/);
            const freq = freqM ? Math.abs(Number(freqM[1])) : 1;
            const radPeriod = (2 * Math.PI) / Math.max(freq, 0.25);
            period = inDegrees ? (radPeriod * 180) / Math.PI : radPeriod;
            const sampleSteps = 400;
            const radRoots = [];
            for (let i = 0; i < sampleSteps; i++) {
              const x1 = (i / sampleSteps) * radPeriod;
              const x2 = ((i + 1) / sampleSteps) * radPeriod;
              const y1 = diffFn(x1), y2 = diffFn(x2);
              if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
              if (Math.abs(y1) < 1e-6) {
                if (!radRoots.some((r) => Math.abs(r - x1) < 1e-3)) radRoots.push(x1);
              } else if (y1 * y2 < 0) {
                let lo = x1, hi = x2;
                for (let k = 0; k < 40; k++) {
                  const mid = (lo + hi) / 2;
                  if (diffFn(lo) * diffFn(mid) <= 0) hi = mid; else lo = mid;
                }
                const r = (lo + hi) / 2;
                if (!radRoots.some((p) => Math.abs(p - r) < 1e-3)) radRoots.push(r);
              } else {
                const xm = (x1 + x2) / 2;
                const ym = diffFn(xm);
                if (Math.abs(ym) < Math.abs(y1) && Math.abs(ym) < Math.abs(y2)) {
                  let lo = x1, hi = x2;
                  for (let k = 0; k < 40; k++) {
                    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
                    if (Math.abs(diffFn(m1)) < Math.abs(diffFn(m2))) hi = m2; else lo = m1;
                  }
                  const r = (lo + hi) / 2;
                  if (Math.abs(diffFn(r)) < 1e-5 && !radRoots.some((p) => Math.abs(p - r) < 1e-3)) {
                    radRoots.push(r);
                  }
                }
              }
            }
            periodRoots = radRoots.map((r) => (inDegrees ? (r * 180) / Math.PI : r));
          }

          const angTol = inDegrees ? 0.35 : 0.035;
          const circDist = (a, b) => {
            const d = Math.abs((((a - b) % period) + period) % period);
            return Math.min(d, period - d);
          };

          const evalChoiceInUnit = (brExpr, nVal) => {
            const cleaned = inDegrees
              ? brExpr.replace(/\\degree|\^\s*\{\s*\\circ\s*\}|\^\s*\\circ|°/g, '')
              : brExpr;
            return evalExprT11(cleaned, { n: nVal, k: nVal });
          };

          const isValidRoot = (xVal) => periodRoots.some((pr) => circDist(xVal, pr) <= angTol);

          const wantAllSolutions = /toàn bộ các nghiệm|tất cả các nghiệm|all solutions/i.test(lc);
          const matchedFull = [];
          const matchedBranch = [];

          for (let i = 0; i < choices.length; i++) {
            const rawChoice = normT11Latex(choices[i].content || choices[i].latex || '').trim();
            if (!rawChoice || /không có nghiệm|vô nghiệm/i.test(rawChoice)) continue;
            const rawBranches = rawChoice
              .split(/\s+(?:hoặc|và|or)\s+|;|\\\\/i)
              .map((b) => b.replace(/\$/g, '').replace(/^[a-zA-Z\\theta]+\s*=\s*/, '').trim())
              .filter(Boolean);
            const expandedBranches = [];
            for (const br of rawBranches) {
              if (/\\pm|±/.test(br)) {
                expandedBranches.push(br.replace(/\\pm|±/g, '+'), br.replace(/\\pm|±/g, '-'));
              } else {
                expandedBranches.push(br);
              }
            }
            if (expandedBranches.length === 0) continue;

            let allValid = true;
            let hasValidStep = true;
            const hitPoints = [];
            for (const cLatex of expandedBranches) {
              const x0 = evalChoiceInUnit(cLatex, 0);
              const x1 = evalChoiceInUnit(cLatex, 1);
              if (!Number.isFinite(x0) || !Number.isFinite(x1)) { allValid = false; break; }
              const step = Math.abs(x1 - x0);
              // Reject steps that skip periods (e.g. + 360*n when period is 40°!) or zero step
              if (step < 1e-6 || step > period * 1.15) {
                hasValidStep = false;
              }
              // Check every n in [-4..4] lands on an exact root family!
              for (let n = -4; n <= 4; n++) {
                const xv = evalChoiceInUnit(cLatex, n);
                if (!Number.isFinite(xv) || !isValidRoot(xv)) {
                  allValid = false;
                  break;
                }
                hitPoints.push(((xv % period) + period) % period);
              }
              if (!allValid) break;
            }
            if (!allValid || !hasValidStep) continue;

            const coversAll =
              periodRoots.length > 0 &&
              periodRoots.every((pr) => hitPoints.some((hp) => circDist(hp, pr) <= angTol));
            if (coversAll) matchedFull.push(i);
            matchedBranch.push(i);
          }

          // On `multipleSelect` (e.g. solve-advanced-sinusoidal-equations), each checkbox is typically ONE valid branch
          // (so selecting ALL matchedBranch checkboxes yields the complete solution set!).
          // If one or more single choices already cover ALL roots and we're NOT multi-select, pick matchedFull.
          const finalMatched = multipleSelect
            ? (matchedBranch.length > 0 ? matchedBranch : matchedFull)
            : (wantAllSolutions && matchedFull.length > 0 ? matchedFull : (matchedBranch.length > 0 ? matchedBranch : matchedFull));

          if (finalMatched.length > 0) {
            const unitTxt = inDegrees ? '^\\circ' : '';
            const steps = [
              `Giải phương trình lượng giác: $${eqBlock}$ (đơn vị ${inDegrees ? 'độ' : 'rađian'}, chu kỳ $T = ${roundHalfUpNumber(period, 4)}${unitTxt}$).`,
              `Các họ nghiệm chính trên $[0; T)$: ${periodRoots.map((r) => `$${roundHalfUpNumber(r, 2)}${unitTxt}$`).join(' và ')}.`,
              `Chọn đáp án khớp: ${finalMatched.map((i) => choices[i].content).join(', ')}.`
            ];
            return multipleSelect
              ? { ok: true, action: 'multi_radio', choiceIndices: finalMatched, choiceIndex: finalMatched[0], steps }
              : { ok: true, action: 'radio', choiceIndex: finalMatched[0], steps };
          }
        } else if (widgetType === 'numeric' || widgetType === 'expression') {
          // Numeric/expression root in interval (e.g. smallest positive solution!)
          let lo = 0, hi = 2 * Math.PI;
          const intM = norm.match(/(?:trong\s*(?:đoạn|khoảng)|từ)\s*\$?([^$]+?)\$?\s*(?:đến|;)\s*\$?([^$.,\]]+)\$?/i);
          if (intM) {
            const a = evalExprT11(intM[1], {}), b = evalExprT11(intM[2], {});
            if (Number.isFinite(a) && Number.isFinite(b) && b > a) { lo = a; hi = b; }
          }
          const wantSmallestPos = /dương nhỏ nhất|smallest positive/i.test(lc);
          if (wantSmallestPos) { lo = 1e-4; hi = 2 * Math.PI; }
          const found = [];
          const N = 600;
          for (let i = 0; i < N; i++) {
            const x1 = lo + ((hi - lo) * i) / N;
            const x2 = lo + ((hi - lo) * (i + 1)) / N;
            const y1 = diffFn(x1), y2 = diffFn(x2);
            if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
            if (Math.abs(y1) < 1e-6) { found.push(x1); }
            else if (y1 * y2 < 0) {
              let a = x1, b = x2;
              for (let k = 0; k < 40; k++) {
                const m = (a + b) / 2;
                if (diffFn(a) * diffFn(m) <= 0) b = m; else a = m;
              }
              found.push((a + b) / 2);
            }
          }
          if (found.length > 0) {
            const ans = found[0];
            const rd = detectRoundingDecimals(rawContent);
            return buildAnswerPlan(ans, {
              widgetType, choices, roundingDecimals: rd, allowPi: rd === null,
              steps: [
                `Giải phương trình lượng giác $${eqBlock}$ trên $[${roundHalfUpNumber(lo, 2)}; ${roundHalfUpNumber(hi, 2)}]$.`,
                `Tìm được nghiệm thỏa mãn: $${vName} \\approx ${roundHalfUpNumber(ans, rd ?? 4)}$.`
              ]
            });
          }
        }
      }
    }

    return null;
  }

  function solveSinusoidalErrorAnalysis(norm, choices) {
    const lc = norm.toLowerCase();
    // Extract target equation: \sin x = c or \cos x = c
    const eqM = norm.match(/\\(sin|cos)\s*(?:\(?([a-z])\)?)\s*=\s*([+-]?\d+(?:\.\d+)?)/);
    if (!eqM) return null;
    const trigFn = eqM[1];
    const rhs = Number(eqM[3]);
    const truePrincipal = trigFn === 'sin' ? Math.asin(rhs) : Math.acos(rhs);
    const trueDeg = (truePrincipal * 180) / Math.PI;

    // Extract interval [lo, hi] (default [0, 2*pi]) — handles "trong đoạn từ $-4\pi$ đến $0$"!
    let lo = 0, hi = 2 * Math.PI;
    const intM = norm.match(/(?:trong\s+đoạn\s+từ|trong\s+khoảng\s+từ|trong\s+đoạn|từ)\s*\$?([^$\n]+?)\$?\s*đến\s*\$?([^$.,\n\s]+)\$?/i);
    if (intM) {
      const a = evalExprT11(intM[1], {});
      const b = evalExprT11(intM[2], {});
      if (Number.isFinite(a) && Number.isFinite(b)) { lo = a; hi = b; }
    }

    // Compute TRUE solutions in [lo, hi]
    const trueRoots = [];
    const base2 = trigFn === 'sin' ? Math.PI - truePrincipal : -truePrincipal;
    for (const base of [truePrincipal, base2]) {
      for (let k = -5; k <= 5; k++) {
        const r = base + 2 * Math.PI * k;
        if (r >= lo - 1e-4 && r <= hi + 1e-4) {
          if (!trueRoots.some((t) => Math.abs(t - r) < 1e-2)) trueRoots.push(r);
        }
      }
    }
    trueRoots.sort((a, b) => a - b);

    // Inspect student's work:
    // 1. Check degree vs radian mistake
    const arcM = norm.match(/(?:arcsin|arccos)\([^)]*\)\s*\\\\+\s*[a-z]\s*(?:=|\\approx)\s*([+-]?\d+(?:\.\d+)?)/i);
    const studentPrincipal = arcM ? Number(arcM[1]) : NaN;
    const isDegMistake = Number.isFinite(studentPrincipal) &&
      Math.abs(studentPrincipal - trueDeg) < 0.5 &&
      Math.abs(studentPrincipal - truePrincipal) > 0.5;

    // 2. Check wrong symmetry rule (cos rule -x used for sin, or sin rule pi-x used for cos)
    const usedCosSymForSin = trigFn === 'sin' && /\\sin\s*\(\s*-\s*[a-z]\s*\)/.test(norm);
    const usedSinSymForCos = trigFn === 'cos' && /\\cos\s*\(\s*\\pi\s*-\s*[a-z]\s*\)/.test(norm);
    const isWrongSym = usedCosSymForSin || usedSinSymForCos;

    // 3. Extract student's concluded roots from ">Các nghiệm cần tìm...", ">Trong số các nghiệm... nên x ≈ ..." or conclusion line
    const workStart = norm.indexOf('bài làm') !== -1 ? norm.indexOf('bài làm') : 0;
    const workSection = norm.slice(workStart);
    const conclThenM = workSection.match(/nên\s*\$?[a-z]\s*(?:=|\\approx)\s*([^\n.]+)/i);
    const conclM = conclThenM || workSection.match(/(?:Các nghiệm cần tìm|nghiệm của|kết luận|phương trình vô nghiệm|không có nghiệm|Trong số các nghiệm)[^\n]*/i);
    const studentRoots = conclM
      ? Array.from((conclThenM ? conclThenM[1] : conclM[0]).matchAll(/([+-]?\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]))
      : [];

    // Split trueRoots by family: family 1 (truePrincipal + 2pi*k) vs family 2 (base2 + 2pi*k)
    const fam1Roots = [];
    const fam2Roots = [];
    for (let k = -5; k <= 5; k++) {
      const r1 = truePrincipal + 2 * Math.PI * k;
      if (r1 >= lo - 1e-4 && r1 <= hi + 1e-4) fam1Roots.push(r1);
      const r2 = base2 + 2 * Math.PI * k;
      if (r2 >= lo - 1e-4 && r2 <= hi + 1e-4 && !fam1Roots.some((x) => Math.abs(x - r2) < 1e-2)) fam2Roots.push(r2);
    }

    const hasOutOfRangeRoot = studentRoots.some((r) => r < lo - 0.05 || r > hi + 0.05);
    const periodicFamiliesCount = (workSection.match(/\+\s*2\s*\\pi\s*n/g) || []).length;
    const missingFam2 = fam2Roots.length > 0 && fam2Roots.some((tr) => !studentRoots.some((sr) => Math.abs(sr - tr) < 0.08));
    const forgotSymmetry =
      periodicFamiliesCount === 1 &&
      missingFam2 &&
      !(lo < -0.5 && fam1Roots.some((r) => r < -0.05 && !studentRoots.some((sr) => Math.abs(sr - r) < 0.08)));
    const forgotNegativeN =
      lo < -0.5 &&
      trueRoots.some((r) => r < -0.05) &&
      !studentRoots.some((r) => r < -0.05) &&
      !/n\s*=\s*-1|-\s*2\\pi|-\s*4\\pi/.test(workSection);
    const missingTrueRoot =
      forgotSymmetry ||
      forgotNegativeN ||
      (studentRoots.length === 0 && trueRoots.length > 0 && /vô nghiệm|không có nghiệm|không tìm được/i.test(norm)) ||
      (studentRoots.length > 0 && trueRoots.some((tr) => !studentRoots.some((sr) => Math.abs(sr - tr) < 0.08)));

    const findChoice = (re) => choices.findIndex((c) => re.test(String(c.content || c.text || '')));
    let picked = -1;
    let reason = '';

    if (isDegMistake) {
      picked = findChoice(/theo độ|đơn vị độ|instead of radian/i);
      reason = 'Học sinh tính arcsin/arccos theo độ thay vì rađian.';
    } else if (isWrongSym) {
      picked = findChoice(/tính chất đúng cho hàm (?:cos|sin)|nhưng không đúng cho hàm/i);
      reason = 'Học sinh áp dụng nhầm công thức đối xứng giữa sin và cos.';
    } else if (forgotSymmetry) {
      picked = findChoice(/quên áp dụng.*tính chất|tính chất.*tìm thiếu|tính chất đối xứng/i);
      if (picked === -1) picked = findChoice(/thiếu|chưa tìm đủ/i);
      reason = `Học sinh chỉ xét một họ nghiệm và quên áp dụng tính chất đối xứng nên tìm thiếu nghiệm trên đoạn [${roundHalfUpNumber(lo, 2)}; ${roundHalfUpNumber(hi, 2)}].`;
    } else if (forgotNegativeN) {
      picked = findChoice(/n\s*\$?\s*âm|giá trị.*âm|quên thử.*âm/i);
      if (picked === -1) picked = findChoice(/quên thử|thiếu/i);
      reason = `Đoạn cần tìm chứa số âm $[${roundHalfUpNumber(lo, 2)}; ${roundHalfUpNumber(hi, 2)}]$ nhưng học sinh quên thử các giá trị $n$ âm.`;
    } else if (hasOutOfRangeRoot) {
      picked = findChoice(/nằm ngoài|không thuộc đoạn|ngoài khoảng|không nằm trong|thừa.*nghiệm|bao gồm.*nghiệm/i);
      reason = `Học sinh lấy cả nghiệm nằm ngoài đoạn [${roundHalfUpNumber(lo, 2)}; ${roundHalfUpNumber(hi, 2)}] (nghiệm đúng là ${trueRoots.map((r) => roundHalfUpNumber(r, 2)).join('; ')}).`;
    } else if (missingTrueRoot) {
      picked = findChoice(/thiếu|quên thử|chưa tìm đủ|âm nên tìm thiếu/i);
      reason = `Học sinh bỏ sót nghiệm thuộc đoạn [${roundHalfUpNumber(lo, 2)}; ${roundHalfUpNumber(hi, 2)}].`;
    } else {
      picked = findChoice(/không mắc lỗi|không có lỗi|đúng hoàn toàn/i);
      reason = 'Lời giải hoàn toàn chính xác.';
    }

    if (picked !== -1) {
      return {
        ok: true,
        action: 'radio',
        choiceIndex: picked,
        steps: [
          `Phương trình $\\${trigFn} x = ${rhs}$ trên đoạn $[${roundHalfUpNumber(lo, 2)}; ${roundHalfUpNumber(hi, 2)}]$ có nghiệm đúng: ${trueRoots.map((r) => roundHalfUpNumber(r, 2)).join(', ')}.`,
          reason
        ]
      };
    }
    return null;
  }

  // =========================================================================
  // 5. CHAPTER 2 SOLVER — Dãy số, Cấp số cộng & Cấp số nhân (16 exercises)
  // =========================================================================
  function extractSequenceTerms(rawContent) {
    const norm = normT11Latex(rawContent);
    const blocks = extractMathBlocks(norm);
    for (const b of blocks) {
      if (b.includes('=') || b.includes('\\sum') || b.includes('\\cases')) continue;
      // 1. Comma- or semicolon-separated sequence: `a_1, a_2, a_3, ...` or `100; 50; 25; 12.5; ...`
      const parts = b.replace(/\\dots|\.\.\.|…/g, '').split(/[,;]/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 3) {
        const fracs = parts.map(parseFracLatex);
        if (fracs.every((f) => f !== null)) return fracs;
      }
      // 2. Open-ended `+/-` series ending with `...` (e.g. `1024+512+256+...`, `-0.5 + 1.5 - 4.5 ...`, `5 + \frac{15}{4} + \frac{45}{16} + ...`, `1 + 1.2 + 1.2^2 + 1.2^3 ...`)
      if (/(?:\\dots|\.\.\.|…)\s*$/.test(b.trim())) {
        const prefix = b.replace(/(?:\+|-)?\s*(?:\\dots|\.\.\.|…)\s*$/, '').trim();
        const termTokens = splitTopLevelSignedTerms(prefix);
        if (termTokens.length >= 3) {
          const vals = termTokens.map((t) => {
            const f = parseFracLatex(t);
            if (f) return f;
            const v = evalExprT11(t, {});
            return Number.isFinite(v) ? floatToFracT11(v, 10000, 1e-7) : null;
          });
          if (vals.every((f) => f !== null)) return vals;
        }
      }
    }
    return null;
  }

  function splitTopLevelSignedTerms(expr) {
    const s = String(expr || '').trim();
    if (!s) return [];
    const terms = [];
    let cur = '';
    let depthB = 0, depthP = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '{') depthB++;
      else if (ch === '}') depthB = Math.max(0, depthB - 1);
      else if (ch === '(') depthP++;
      else if (ch === ')') depthP = Math.max(0, depthP - 1);
      if (depthB === 0 && depthP === 0 && (ch === '+' || ch === '-') && cur.trim() && !/[\^eE(*\/+-]$/.test(cur.trim())) {
        terms.push(cur.trim());
        cur = ch === '-' ? '-' : '';
        continue;
      }
      cur += ch;
    }
    if (cur.trim()) terms.push(cur.trim());
    return terms;
  }

  function parseRecursiveSequence(rawContent) {
    const norm = normT11Latex(rawContent);
    // Support BOTH subscript `f_1 = val` AND function notation `f(1) = val`!
    const firstM = norm.match(/([a-zA-Z])(?:_\{?\s*1\s*\}?|\(\s*1\s*\))\s*=\s*([^\n$]+?)(?=\s*\\\\|\$|\n|$)/);
    if (!firstM) return null;
    const fnVar = firstM[1];
    const a1 = parseFracLatex(firstM[2]);
    if (!a1) return null;

    const lhsPat = `${fnVar}(?:_\\{?\\s*[nik]\\s*\\}?|\\(\\s*[nik]\\s*\\))`;
    const prevPat = `${fnVar}(?:_\\{?\\s*[nik]\\s*-\\s*1\\s*\\}?|\\(\\s*[nik]\\s*-\\s*1\\s*\\))`;

    // Extract recurrence: f(n) = f(n-1) * q  OR  f(n) = q * f(n-1)  OR  f(n) = f(n-1) + d
    const recMulM = norm.match(new RegExp(`${lhsPat}\\s*=\\s*${prevPat}\\s*(?:\\\\cdot|\\*)\\s*\\(?([^\\n$)]+?)(?=\\)|\\s*\\\\\\\\|\\$|\\n|$)`));
    if (recMulM) {
      const q = parseFracLatex(recMulM[1]);
      if (q) return { kind: 'geometric', fnVar, a1, q };
    }
    const recMulLeftM = norm.match(new RegExp(`${lhsPat}\\s*=\\s*\\(?([^\\n$=]+?)\\)?\\s*(?:\\\\cdot|\\*)\\s*${prevPat}`));
    if (recMulLeftM) {
      const q = parseFracLatex(recMulLeftM[1]);
      if (q) return { kind: 'geometric', fnVar, a1, q };
    }
    const recAddM = norm.match(new RegExp(`${lhsPat}\\s*=\\s*${prevPat}\\s*([+-]\\s*[^\\n$]+?)(?=\\s*\\\\\\\\|\\$|\\n|$)`));
    if (recAddM) {
      const d = parseFracLatex(recAddM[1]);
      if (d) return { kind: 'arithmetic', fnVar, a1, d };
    }
    return null;
  }

  function solveCh2SequencesAndSeries(rawContent, choices, slug, widgetType) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();
    const F = getFracClass();

    // 2.1 Finite Sigma Notation (`evaluating-basic-sigma-notation`, `arithmetic_series`, `geometric-series--1`)
    if (/\\sum/.test(norm) && !/\\infty|\+∞/.test(norm)) {
      const sigM = norm.match(/\\sum(?:\s*\\limits)?\s*_\{+\s*([a-zA-Z])\s*=\s*([+-]?\d+)\s*\}+\s*\^\{+\s*([+-]?\d+)\s*\}+\s*([\s\S]+?)(?:=|\\approx|\$|$)/);
      if (sigM) {
        const idxVar = sigM[1];
        const lo = parseInt(sigM[2], 10);
        const hi = parseInt(sigM[3], 10);
        let body = sigM[4].replace(/\$/g, '').trim();
        // Strip outer balanced braces {{...}}
        while (body.startsWith('{') && body.endsWith('}')) {
          let d = 0, bal = true;
          for (let i = 0; i < body.length - 1; i++) {
            if (body[i] === '{') d++; else if (body[i] === '}') d--;
            if (d === 0) { bal = false; break; }
          }
          if (bal) body = body.slice(1, -1).trim(); else break;
        }
        if (hi >= lo && hi - lo <= 50000) {
          const ast = parseLatexToAST(body);
          let sum = 0;
          let allOk = true;
          for (let k = lo; k <= hi; k++) {
            const v = evalAST(ast, { [idxVar]: k });
            if (!Number.isFinite(v)) { allOk = false; break; }
            sum += v;
          }
          if (allOk) {
            const steps = [
              `Tính tổng $\\sum_{${idxVar}=${lo}}^{${hi}} (${body})$ gồm $N = ${hi - lo + 1}$ số hạng.`,
              `Số hạng đầu $u_1 = ${roundHalfUpNumber(evalAST(ast, { [idxVar]: lo }), 4)}$, số hạng cuối $u_N = ${roundHalfUpNumber(evalAST(ast, { [idxVar]: hi }), 4)}$.`,
              `Tổng $S = ${roundHalfUpNumber(sum, 6)}$.`
            ];
            return buildAnswerPlan(sum, { widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent), steps });
          }
        }
      }
    }

    // 2.2 Compare two students' explicit formulas (`explicit-formulas-for-arithmetic-sequences`, `sequences-as-functions`)
    if (widgetType === 'radio' && choices.length === 4 &&
        /công thức/i.test(lc) && /bạn nào|ai đúng|who is right/i.test(lc)) {
      const terms = extractSequenceTerms(rawContent);
      if (terms && terms.length >= 3) {
        const startIdx = /số hạng đầu[^.\n]*\$?\s*[a-zA-Z]\s*(?:_\s*\{?\s*0\s*\}?|\(\s*0\s*\))/.test(norm) ? 0 : 1;
        // Extract each student's (optional name + formula): `$f_n = ...$`, `$f _n = ...$`, or `$f(n) = ...$`
        const namedMatches = Array.from(norm.matchAll(/([A-ZÀ-Ỹ][a-zà-ỹ]+)\s+(?:tìm\s*(?:được|ra)|viết|đưa ra|cho rằng)[^$\n]*\$\s*[a-zA-Z]\s*(?:_\s*\{?\s*n\s*\}?|\(\s*n\s*\))\s*=\s*([^$\n]+)/g))
          .map((m) => ({ name: m[1].trim(), expr: m[2].trim() }))
          .filter((item) => /\bn\b|n/.test(item.expr));
        const rawMatches = Array.from(norm.matchAll(/([a-zA-Z])\s*(?:_\s*\{?\s*n\s*\}?|\(\s*n\s*\))\s*=\s*([^$\n]+)/g))
          .map((m) => ({ name: '', expr: m[2].trim() }))
          .filter((item) => /n/.test(item.expr));
        const students = namedMatches.length >= 2 ? namedMatches.slice(0, 2) : rawMatches.slice(0, 2);
        if (students.length >= 2) {
          const checkFormula = (expr) => {
            const ast = parseLatexToAST(expr);
            for (let idx = 0; idx < terms.length; idx++) {
              const v = evalAST(ast, { n: startIdx + idx });
              const expected = terms[idx].toNumber();
              if (!Number.isFinite(v) || Math.abs(v - expected) > 1e-4 * Math.max(1, Math.abs(expected))) return false;
            }
            return true;
          };
          const ok1 = checkFormula(students[0].expr);
          const ok2 = checkFormula(students[1].expr);
          const n1 = students[0].name.toLowerCase();
          const n2 = students[1].name.toLowerCase();
          let idx = -1;
          if (ok1 && ok2) {
            idx = choices.findIndex((c) => {
              const t = String(c.content || c.text || '').toLowerCase();
              return (/cả|both/i.test(t)) && !/sai|không/i.test(t);
            });
          } else if (!ok1 && !ok2) {
            idx = choices.findIndex((c) => /không ai|cả hai đều sai|đều sai|neither/i.test(c.content || c.text || ''));
          } else {
            const winName = ok1 ? n1 : n2;
            const loseName = ok1 ? n2 : n1;
            if (winName) {
              idx = choices.findIndex((c) => {
                const t = String(c.content || c.text || '').toLowerCase();
                return t.includes(winName) && (!loseName || !t.includes(loseName)) && !/cả|không ai/i.test(t);
              });
            }
            if (idx === -1) {
              const firstTwo = choices.map((c, i) => ({ i, t: String(c.content || '') }))
                .filter((c) => /chỉ/i.test(c.t));
              if (firstTwo.length === 2) idx = ok1 ? firstTwo[0].i : firstTwo[1].i;
              else idx = ok1 ? 0 : 1;
            }
          }
          if (idx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: idx,
              steps: [
                `Thay $n = ${startIdx}, ${startIdx + 1}, ${startIdx + 2}$ vào từng công thức và đối chiếu với dãy số (${terms.map((t) => t.toPlainFraction()).join(', ')}):`,
                `Công thức 1 ($${students[0].expr}$): ${ok1 ? 'ĐÚNG' : 'SAI'}. Công thức 2 ($${students[1].expr}$): ${ok2 ? 'ĐÚNG' : 'SAI'}.`,
                `Kết luận: ${choices[idx].content}.`
              ]
            };
          }
        }
      }
    }

    // 2.3 Recursive <-> Explicit conversion & Nth term & Geometric Series from Recursive
    const rec = parseRecursiveSequence(rawContent);
    if (rec) {
      // A. Ask for sum of first N terms of recursive sequence (`geometric-series--1` / `arithmetic_series`)
      const sumNM = lc.match(/tổng\s*(?:của\s*)?\$?(\d+)\$?\s*số hạng đầu/);
      if (sumNM) {
        const N = parseInt(sumNM[1], 10);
        if (rec.kind === 'geometric') {
          const a1 = rec.a1.toNumber(), q = rec.q.toNumber();
          const sn = Math.abs(q - 1) < 1e-12 ? a1 * N : a1 * (1 - Math.pow(q, N)) / (1 - q);
          const steps = [
            `Cấp số nhân có $u_1 = ${rec.a1.toPlainFraction()}$, công bội $q = ${rec.q.toPlainFraction()}$.`,
            `Áp dụng $S_n = u_1 \\cdot \\frac{1 - q^n}{1 - q}$ với $n = ${N}$:`,
            `$S_{${N}} = ${rec.a1.toLatex()} \\cdot \\frac{1 - (${rec.q.toLatex()})^{${N}}}{1 - (${rec.q.toLatex()})} \\approx ${sn.toPrecision(4)}$.`
          ];
          return buildAnswerPlan(sn, { widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent), steps });
        } else {
          const a1 = rec.a1.toNumber(), d = rec.d.toNumber();
          const sn = (N / 2) * (2 * a1 + (N - 1) * d);
          const steps = [
            `Cấp số cộng có $u_1 = ${rec.a1.toPlainFraction()}$, công sai $d = ${rec.d.toPlainFraction()}$.`,
            `$S_{${N}} = \\frac{${N}}{2}[2(${a1}) + ${N - 1}(${d})] = ${sn}$.`
          ];
          return buildAnswerPlan(sn, { widgetType, choices, steps });
        }
      }

      // B. Ask for k-th term (`arithmetic_sequences_2`, `geometric_sequences_2`)
      const kthM = norm.match(/số hạng\s*(?:đứng\s*)?thứ\s*\$?(\d+)/i);
      if (kthM) {
        const k = parseInt(kthM[1], 10);
        if (rec.kind === 'arithmetic') {
          const uk = rec.a1.add(rec.d.mul(new F(k - 1, 1)));
          const steps = [
            `Cấp số cộng có $u_1 = ${rec.a1.toPlainFraction()}$, công sai $d = ${rec.d.toPlainFraction()}$.`,
            `$u_{${k}} = u_1 + (${k} - 1)d = ${rec.a1.toPlainFraction()} + ${k - 1}\\cdot(${rec.d.toPlainFraction()}) = ${uk.toPlainFraction()}$.`
          ];
          return buildAnswerPlan(uk.toNumber(), { widgetType, choices, steps });
        } else {
          let qPow = new F(1, 1);
          for (let i = 0; i < k - 1; i++) qPow = qPow.mul(rec.q);
          const uk = rec.a1.mul(qPow);
          const steps = [
            `Cấp số nhân có $u_1 = ${rec.a1.toPlainFraction()}$, công bội $q = ${rec.q.toPlainFraction()}$.`,
            `$u_{${k}} = u_1 \\cdot q^{${k - 1}} = ${rec.a1.toPlainFraction()} \\cdot (${rec.q.toPlainFraction()})^{${k - 1}} = ${uk.toPlainFraction()}$.`
          ];
          return buildAnswerPlan(uk.toNumber(), { widgetType, choices, steps });
        }
      }

      // C. Ask for explicit formula (`explicit-and-recursive-formulas-of-arithmetic/geometric-sequences`)
      if (/số hạng tổng quát|công thức\s*(?:số hạng\s*)?tổng quát|explicit/i.test(lc)) {
        if (rec.kind === 'arithmetic') {
          const dStr = rec.d.isNegative() ? `${rec.d.toTerminatingDecimalOrFraction(4)}` : `+${rec.d.toTerminatingDecimalOrFraction(4)}`;
          const latex = `${rec.a1.toTerminatingDecimalOrFraction(4)}${dStr}(n-1)`;
          const steps = [
            `Từ hệ thức truy hồi ta có $u_1 = ${rec.a1.toTerminatingDecimalOrFraction(4)}$ và công sai $d = ${rec.d.toTerminatingDecimalOrFraction(4)}$.`,
            `Công thức số hạng tổng quát: $u_n = u_1 + d(n - 1) = ${latex}$.`
          ];
          return { ok: true, action: 'input', latex, plainNumeric: '', keystrokes: buildKeystrokes(latex), steps };
        } else {
          const a1Str = rec.a1.toTerminatingDecimalOrFraction(4);
          const qStr = rec.q.toTerminatingDecimalOrFraction(4);
          const qWrapped = (rec.q.isNegative() || !rec.q.isInteger() || qStr.includes('.')) ? `(${qStr})` : qStr;
          const latex = `${a1Str}\\cdot ${qWrapped}^{n-1}`;
          const steps = [
            `Từ hệ thức truy hồi ta có $u_1 = ${a1Str}$ và công bội $q = ${qStr}$.`,
            `Công thức số hạng tổng quát: $u_n = u_1 \\cdot q^{n-1} = ${latex}$.`
          ];
          return { ok: true, action: 'input', latex, plainNumeric: '', keystrokes: buildKeystrokes(latex), steps };
        }
      }
    }

    // 2.4 Explicit formula given -> convert to recursive OR find k-th term (supports BOTH `f_n =` and `f(n) =`)
    const expFormulaM = norm.match(/([a-zA-Z])(?:_\{?n\}?|\(\s*n\s*\))\s*=\s*([^$\n]+)/);
    if (expFormulaM && /n/.test(expFormulaM[2]) && !rec) {
      const expr = expFormulaM[2].trim();
      const ast = parseLatexToAST(expr);
      const v1 = evalAST(ast, { n: 1 });
      const v2 = evalAST(ast, { n: 2 });
      const v3 = evalAST(ast, { n: 3 });
      if (Number.isFinite(v1) && Number.isFinite(v2) && Number.isFinite(v3)) {
        const kthM = norm.match(/số hạng\s*(?:đứng\s*)?thứ\s*\$?(\d+)/i);
        if (kthM) {
          const k = parseInt(kthM[1], 10);
          const vk = evalAST(ast, { n: k });
          return buildAnswerPlan(vk, {
            widgetType, choices,
            steps: [`Thay $n = ${k}$ vào công thức $${expr}$: $u_{${k}} = ${roundHalfUpNumber(vk, 6)}$.`]
          });
        }
        const sumNM = lc.match(/tổng\s*(?:của\s*)?\$?(\d+)\$?\s*số hạng đầu/);
        if (sumNM) {
          const N = parseInt(sumNM[1], 10);
          const isArith = Math.abs((v3 - v2) - (v2 - v1)) < 1e-6;
          const sn = isArith
            ? (N / 2) * (2 * v1 + (N - 1) * (v2 - v1))
            : (Math.abs(v2 / v1 - 1) < 1e-12 ? v1 * N : v1 * (1 - Math.pow(v2 / v1, N)) / (1 - v2 / v1));
          return buildAnswerPlan(sn, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [`Tính $u_1 = ${v1}, u_2 = ${v2}$, áp dụng công thức tổng ${N} số hạng đầu: $S_{${N}} = ${roundHalfUpNumber(sn, 6)}$.`]
          });
        }
        if (/truy hồi|recursive/i.test(lc)) {
          const isArith = Math.abs((v3 - v2) - (v2 - v1)) < 1e-6;
          let stepVal = isArith ? (v2 - v1) : (v2 / v1);
          // If the second widget is preceded by an explicit minus sign (`a(n-1) - [[box]]`), negate d!
          if (isArith && /-\s*\$?\s*\[\[☃\s*(?:input-number|numeric-input|expression)\s*2\]\]/.test(norm)) {
            stepVal = -stepVal;
          }
          const f1 = formatExactNumberT11(v1);
          const f2 = formatExactNumberT11(stepVal);
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [f1.plainNumeric || f1.latex, f2.plainNumeric || f2.latex],
            steps: [
              `Từ $u_n = ${expr}$: tính $u_1 = ${f1.plainNumeric || f1.latex}$, $u_2 = ${roundHalfUpNumber(v2, 4)}$.`,
              `${isArith ? `Công sai $d = u_2 - u_1 = ${roundHalfUpNumber(v2 - v1, 4)}$` : `Công bội $q = u_2 / u_1 = ${f2.plainNumeric || f2.latex}$`}.`
            ]
          };
        }
      }
    }

    // 2.4b Explicit expanded sum `a_1 + a_2 + a_3 + ... + a_n` (Arithmetic, Geometric, OR Power-progression `1 + q + q^2 + ... + q^m`!)
    // Power-progression check FIRST (Note #30: `$1 + 1.2 + 1.2^2 + 1.2^3 + ... + 1.2^{74}$`)
    const powProgM = norm.match(/\$\s*([+-]?\d+(?:\.\d+)?)\s*\+\s*([+-]?\d+(?:\.\d+)?)\s*\+\s*\2\s*\^\s*\{?\s*2\s*\}?[\s\S]*?(?:\\dots|\.\.\.|…)[\s\S]*?\+\s*\2\s*\^\s*\{?\s*(\d+)\s*\}?\s*\$/);
    if (powProgM) {
      const a0 = Number(powProgM[1]);
      const q = Number(powProgM[2]);
      const maxExp = parseInt(powProgM[3], 10);
      if (Number.isFinite(a0) && Number.isFinite(q) && Math.abs(a0 - 1) < 1e-6 && maxExp >= 2 && Math.abs(q - 1) > 1e-9) {
        const N = maxExp + 1;
        const sn = (1 - Math.pow(q, N)) / (1 - q);
        return buildAnswerPlan(sn, {
          widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
          steps: [
            `Cấp số nhân có $u_1 = 1$, công bội $q = ${q}$, gồm $N = ${maxExp} + 1 = ${N}$ số hạng (từ $q^0$ đến $q^{${maxExp}}$).`,
            `$S_{${N}} = \\frac{1 - ${q}^{${N}}}{1 - ${q}} \\approx ${roundHalfUpNumber(sn, 2)}$.`
          ]
        });
      }
    }

    // Expanded sum with 1 OR 2 terms after `\dots` and optional parentheses around negative numbers (Notes #35, #36: `48 + 45 + 42 + \dots + (-81) + (-84)`)
    for (const blk of extractMathBlocks(norm)) {
      if (!/(?:\\dots|\.\.\.|…)/.test(blk) || blk.includes('\\sum')) continue;
      const dotSplit = blk.split(/(?:\\dots|\.\.\.|…)/);
      if (dotSplit.length !== 2) continue;
      const headPart = dotSplit[0].replace(/[+-]\s*$/, '').trim();
      const tailPart = dotSplit[1].replace(/^\s*\+/, '').replace(/=\s*$/, '').trim();
      if (!headPart || !tailPart) continue;
      const headTerms = splitTopLevelSignedTerms(headPart).map((t) => evalExprT11(t, {}));
      const tailTerms = splitTopLevelSignedTerms(tailPart).map((t) => evalExprT11(t, {}));
      if (headTerms.length >= 3 && tailTerms.length >= 1 && headTerms.every(Number.isFinite) && tailTerms.every(Number.isFinite)) {
        const [t1, t2, t3] = headTerms;
        const tn = tailTerms[tailTerms.length - 1];
        const d1 = t2 - t1, d2 = t3 - t2;
        if (Math.abs(d1 - d2) < 1e-6 && Math.abs(d1) > 1e-9) {
          const nCount = Math.round((tn - t1) / d1) + 1;
          if (nCount >= 3 && Math.abs(t1 + (nCount - 1) * d1 - tn) < 1e-4) {
            const sn = (nCount * (t1 + tn)) / 2;
            return buildAnswerPlan(sn, {
              widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
              steps: [
                `Tổng cấp số cộng với $u_1 = ${t1}$, công sai $d = ${d1}$, số hạng cuối $u_n = ${tn} \\implies n = \\frac{${tn} - (${t1})}{${d1}} + 1 = ${nCount}$.`,
                `$S_{${nCount}} = \\frac{${nCount}(${t1} + (${tn}))}{2} = ${roundHalfUpNumber(sn, 6)}$.`
              ]
            });
          }
        } else if (Math.abs(t1) > 1e-9 && Math.abs(t2) > 1e-9) {
          const q1 = t2 / t1, q2 = t3 / t2;
          if (Math.abs(q1 - q2) < 1e-5 && Math.abs(q1 - 1) > 1e-9) {
            const sn = (tn * q1 - t1) / (q1 - 1);
            return buildAnswerPlan(sn, {
              widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
              steps: [
                `Tổng cấp số nhân với $u_1 = ${t1}$, công bội $q = ${roundHalfUpNumber(q1, 4)}$, số hạng cuối $u_n = ${tn}$.`,
                `$S_n = \\frac{u_n \\cdot q - u_1}{q - 1} = ${roundHalfUpNumber(sn, 6)}$.`
              ]
            });
          }
        }
      }
    }

    // 2.5 Sequence terms given -> Extend next term OR k-th term OR Write Recursive OR Write Explicit (input OR radio!)
    const terms = extractSequenceTerms(rawContent);
    if (terms && terms.length >= 3) {
      const d1 = terms[1].sub(terms[0]);
      const d2 = terms[2].sub(terms[1]);
      const isArith = d1.equals(d2);
      const isGeom = !terms[0].isZero() && !terms[1].isZero() && terms[1].div(terms[0]).equals(terms[2].div(terms[1]));

      if (isArith || isGeom) {
        const isGeomMode = /cấp số nhân|geometric/i.test(lc) ? isGeom : (isArith ? false : isGeom);
        const a1 = terms[0];
        const step = isGeomMode ? terms[1].div(terms[0]) : d1;

        // Recursive formula (2 inputs: c_1 and d or q)
        if (/truy hồi|recursive/i.test(lc)) {
          const s1 = a1.toTerminatingDecimalOrFraction(4);
          let stepOut = step;
          if (!isGeomMode && /-\s*\$?\s*\[\[☃\s*(?:input-number|numeric-input|expression)\s*2\]\]/.test(norm)) {
            stepOut = step.neg();
          }
          const s2 = stepOut.toTerminatingDecimalOrFraction(4);
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [s1, s2],
            steps: [
              `Số hạng đầu $u_1 = ${s1}$.`,
              isGeomMode
                ? `Công bội $q = u_2 : u_1 = ${terms[1].toPlainFraction()} : ${a1.toPlainFraction()} = ${s2}$.`
                : `Công sai $d = u_2 - u_1 = ${terms[1].toPlainFraction()} - (${a1.toPlainFraction()}) = ${step.toTerminatingDecimalOrFraction(4)}$.`
            ]
          };
        }

        // Explicit formula (expression OR radio!)
        if (/số hạng tổng quát|công thức.*tổng quát|explicit/i.test(lc)) {
          if (widgetType === 'radio' && choices.length >= 2) {
            for (let i = 0; i < choices.length; i++) {
              const cn = normT11Latex(choices[i].content || '').replace(/\$/g, '').replace(/^[a-zA-Z](?:_\{?n\}?|\(\s*n\s*\))\s*=\s*/, '').trim();
              if (!cn) continue;
              const ast = parseLatexToAST(cn);
              const okAll = terms.every((tm, idx) => {
                const v = evalAST(ast, { n: idx + 1 });
                return Number.isFinite(v) && Math.abs(v - tm.toNumber()) < 1e-4;
              });
              if (okAll) {
                return {
                  ok: true, action: 'radio', choiceIndex: i,
                  steps: [
                    `Dãy có $u_1 = ${a1.toPlainFraction()}$, ${isGeomMode ? 'công bội $q$' : 'công sai $d$'} $= ${step.toPlainFraction()}$.`,
                    `Kiểm chứng tại $n = 1, 2, 3$ → đáp án đúng là ${choices[i].content}.`
                  ]
                };
              }
            }
          }
          if (widgetType === 'expression') {
            const a1s = a1.toTerminatingDecimalOrFraction(4);
            const ss = step.toTerminatingDecimalOrFraction(4);
            const latex = isGeomMode
              ? `${a1s}\\cdot(${ss})^{n-1}`
              : `${a1s}${step.isNegative() ? ss : '+' + ss}(n-1)`;
            return {
              ok: true,
              action: 'input',
              latex,
              plainNumeric: '',
              keystrokes: buildKeystrokes(latex),
              steps: [`Số hạng đầu $u_1 = ${a1s}$, ${isGeomMode ? 'công bội $q$' : 'công sai $d$'} $= ${ss} \\implies u_n = ${latex}$.`]
            };
          }
        }

        // k-th term directly from given sequence terms!
        const kthM = norm.match(/số hạng\s*(?:đứng\s*)?thứ\s*\$?(\d+)/i);
        if (kthM) {
          const k = parseInt(kthM[1], 10);
          if (k >= 1) {
            const ukVal = isGeomMode
              ? a1.toNumber() * Math.pow(step.toNumber(), k - 1)
              : a1.toNumber() + (k - 1) * step.toNumber();
            return buildAnswerPlan(ukVal, {
              widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
              steps: [
                `Từ dãy số ta có $u_1 = ${a1.toPlainFraction()}$, ${isGeomMode ? `công bội $q = ${step.toPlainFraction()}$` : `công sai $d = ${step.toPlainFraction()}$`}.`,
                isGeomMode
                  ? `$u_{${k}} = u_1 \\cdot q^{${k - 1}} = ${roundHalfUpNumber(ukVal, 6)}$.`
                  : `$u_{${k}} = u_1 + (${k} - 1)d = ${roundHalfUpNumber(ukVal, 6)}$.`
              ]
            });
          }
        }

        // Sum of first N terms
        const sumNM = lc.match(/tổng\s*(?:của\s*)?\$?(\d+)\$?\s*số hạng đầu/);
        if (sumNM) {
          const N = parseInt(sumNM[1], 10);
          const sn = isGeomMode
            ? (Math.abs(step.toNumber() - 1) < 1e-12 ? a1.toNumber() * N : a1.toNumber() * (1 - Math.pow(step.toNumber(), N)) / (1 - step.toNumber()))
            : (N / 2) * (2 * a1.toNumber() + (N - 1) * step.toNumber());
          return buildAnswerPlan(sn, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [`Áp dụng công thức tổng ${N} số hạng đầu: $S_{${N}} = ${roundHalfUpNumber(sn, 6)}$.`]
          });
        }

        // Next term (`arithmetic_sequences_1`, `geometric_sequences_1`, `extend-geometric-sequences-negatives-fractions`)
        if (/số hạng tiếp theo|next term/i.test(lc) || widgetType === 'numeric') {
          const last = terms[terms.length - 1];
          const next = isGeomMode ? last.mul(step) : last.add(step);
          const plain = next.toTerminatingDecimalOrFraction(4);
          const latex = next.toLatex();
          return {
            ok: true,
            action: 'input',
            latex,
            plainNumeric: plain,
            keystrokes: buildKeystrokes(plain),
            steps: [
              isGeomMode
                ? `Công bội $q = ${terms[1].toPlainFraction()} : (${terms[0].toPlainFraction()}) = ${step.toPlainFraction()}$.`
                : `Công sai $d = ${terms[1].toPlainFraction()} - (${terms[0].toPlainFraction()}) = ${step.toPlainFraction()}$.`,
              `Số hạng tiếp theo: $${last.toPlainFraction()} ${isGeomMode ? '\\cdot' : '+'} (${step.toPlainFraction()}) = ${plain}$.`
            ]
          };
        }
      }
    }

    // 2.6 Geometric / Arithmetic Series Word Problems (`geometric-series-formula`, `geometric-series`)
    if (slug === 'geometric-series-formula' || slug === 'geometric-series' || slug === 'geometric-series--1' ||
        /cấp số nhân|tổng quãng đường|tổng số tiền|tổng số người|tổng độ dài|tổng cộng|cuối ngày thứ|vòng cung|vòng đu|lần đu|tiền lương|khai trương/i.test(lc)) {
      const roundDec = detectRoundingDecimals(rawContent);
      // Helper: extract ratio q from prose
      const extractWordRatio = () => {
        const rExpl = norm.match(/công bội\s*(?:bằng|là|=)\s*\$?\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\$?/i);
        if (rExpl) return evalExprT11(rExpl[1], {});
        const pctIncM = norm.match(/(?:tăng\s*thêm|nhiều hơn|đã\s*tăng|tăng)\s*\$?(\d+(?:\.\d+)?)\s*\\%/i);
        if (pctIncM) return 1 + Number(pctIncM[1]) / 100;
        const pctDecM = norm.match(/(?:giảm\s*đi|ít hơn|giảm)\s*\$?(\d+(?:\.\d+)?)\s*\\%/i);
        if (pctDecM) return 1 - Number(pctDecM[1]) / 100;
        const pctOfM = norm.match(/(?:được|bằng|là)\s*\$?(\d+(?:\.\d+)?)\s*\\%/i);
        if (pctOfM) return Number(pctOfM[1]) / 100;
        const fracOfM = norm.match(/(?:bằng|được|gấp)\s*\$?(\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)\$?\s*(?:lần|quãng|số|chiều|độ cao|độ dài|vòng|tiền)/i);
        if (fracOfM) return evalExprT11(fracOfM[1], {});
        if (/gấp đôi|gấp 2/i.test(lc)) return 2;
        if (/gấp ba|gấp 3/i.test(lc)) return 3;
        if (/một nửa|bằng\s*1\/2/i.test(lc)) return 0.5;
        // Vietnamese spoken fractions: "một phần ba" = 1/3, "hai phần năm" = 2/5, "ba phần tư" = 3/4, ...
        const vnNumMap = { một: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10 };
        const vnFracM = lc.match(/\b(một|hai|ba|bốn|năm|sáu|bảy|tám|chín)\s+phần\s+(hai|ba|tư|bốn|năm|sáu|bảy|tám|chín|mười)\b/i);
        if (vnFracM) {
          const num = vnNumMap[vnFracM[1].toLowerCase()];
          const den = vnNumMap[vnFracM[2].toLowerCase()];
          if (num && den) return num / den;
        }
        return NaN;
      };

      const askSection = (lc.match(/\*\*[^*]*(?:hỏi|tìm|tính)[^*]*\*\*/i)?.[0] || lc.match(/(?:hỏi|tìm)[^.\n]*\?/i)?.[0] || lc);
      const asksForSumOrFormula = /tổng\s*(?:số|độ dài|quãng đường|cộng|của|\d+|n\b)|biểu thức nào|sau\s*\$?(?:\d+|n)\$?\s*(?:ngày|năm|tuần|tháng|lần|giờ)\s*đầu|trong\s*\$?(?:\d+|n)\$?\s*(?:ngày|năm|tuần|tháng|lần|giờ)[^?\n]*đầu/i.test(askSection);
      const isAskFirstTerm = !asksForSumOrFormula && /tìm\s*số hạng đầu|(?:ngày|năm|tuần|tháng|giờ|lần|vòng(?:\s*đu)?|khách|người|lương|quãng đường)[^?\n]*(?:ngày khai trương|ngày đầu|năm đầu|lần đầu|vòng đu đầu|ban đầu|đầu tiên|thứ nhất)/i.test(askSection);

      // Pattern 1b: REVERSE Geometric Series — Find u_1 given q, N, S_N! (Notes #3, #21, #22, #24, #33 — MUST run BEFORE Pattern 1 & 2!)
      const sumEqM =
        norm.match(/tổng\s*(?:của\s*)?\$?(\d+)\$?\s*số hạng đầu(?:\s*tiên)?\s*(?:bằng|là|=)\s*\$?\s*([+-]?\d+(?:\.\d+)?)(?:\s*\\(?:text|mathrm)\{[^}]*\})?\s*\$?/i) ||
        norm.match(/tổng\s*(?:độ dài|quãng đường|số\s*(?:người|khách|tiền|bước)?)?[^.\n]*?(?:của|trong)\s*\$?(\d+)\$?\s*(?:ngày|tuần|tháng|năm|lần(?:\s*đu)?|giờ|chuyến)[^.\n]*?(?:bằng|là|=)\s*\$?\s*([+-]?\d+(?:\.\d+)?)(?:\s*\\(?:text|mathrm)\{[^}]*\})?\s*\$?/i) ||
        norm.match(/trong\s*\$?(\d+)\$?\s*(?:ngày|tuần|tháng|năm|lần(?:\s*đu)?|giờ)[^.\n]*?,\s*tổng[^.\n]*?(?:bằng|là|=)\s*\$?\s*([+-]?\d+(?:\.\d+)?)(?:\s*\\(?:text|mathrm)\{[^}]*\})?\s*\$?/i);
      let revN = sumEqM ? parseInt(sumEqM[1], 10) : NaN;
      let revSn = sumEqM ? Number(sumEqM[2]) : NaN;
      if (!Number.isFinite(revSn) && isAskFirstTerm) {
        // Multi-sentence reverse pattern (e.g. "#3": "... trong $3$ ngày liên tiếp. ... tổng cộng $83.25$ km ...")
        const nRevM = norm.match(/(?:trong|của|sau)\s*\$?(\d+)\$?\s*(?:ngày|tuần|tháng|năm|lần(?:\s*đu)?|giờ|số hạng)/i);
        const sRevM = norm.match(/(?:tổng cộng|tổng\s*(?:độ dài|quãng đường|số tiền(?:\s*lương)?|số\s*(?:người|khách))?[^.\n]*?(?:bằng|là|=))\s*\$?\s*([+-]?\d+(?:\.\d+)?)(?:\s*\\(?:text|mathrm)\{[^}]*\})?\s*\$?/i);
        if (nRevM && sRevM) {
          revN = parseInt(nRevM[1], 10);
          revSn = Number(sRevM[1]);
        }
      }
      if (isAskFirstTerm && Number.isFinite(revN) && revN > 0 && Number.isFinite(revSn)) {
        const q = extractWordRatio();
        if (Number.isFinite(q)) {
          const denom = Math.abs(q - 1) < 1e-12 ? revN : (1 - Math.pow(q, revN)) / (1 - q);
          const u1 = revSn / denom;
          const isWordInt = /người|khách/i.test(lc) && roundDec === null;
          return buildAnswerPlan(isWordInt ? Math.round(u1) : u1, {
            widgetType, choices, roundingDecimals: roundDec ?? (isWordInt ? 0 : null),
            steps: [
              `Áp dụng công thức $S_n = u_1 \\cdot \\frac{1 - q^n}{1 - q}$ với $S_{${revN}} = ${revSn}$, $q = ${roundHalfUpNumber(q, 6)}$, $n = ${revN}$:`,
              `$u_1 = \\frac{${revSn} \\cdot (1 - ${roundHalfUpNumber(q, 6)})}{1 - ${roundHalfUpNumber(q, 6)}^{${revN}}} \\approx ${roundHalfUpNumber(u1, roundDec !== null ? roundDec : (isWordInt ? 0 : 4))}$.`
            ]
          });
        }
      }

      // Pattern 1: explicit "công bội bằng r" and "số hạng đầu tiên bằng a" and "tổng N số hạng đầu tiên"
      const rM = norm.match(/công bội\s*(?:bằng|là|=)\s*\$?\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\$?/i);
      const aM = norm.match(/(?<!\d\$?\s*)số hạng đầu(?:\s*tiên)?\s*(?:bằng|là|=)\s*\$?\s*([+-]?(?:\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\}))\s*\$?/i);
      const nM = norm.match(/tổng\s*(?:của\s*)?\$?(\d+)\$?\s*số hạng đầu/i);
      if (rM && aM && nM && !isAskFirstTerm) {
        const q = evalExprT11(rM[1], {});
        const a1 = evalExprT11(aM[1], {});
        const N = parseInt(nM[1], 10);
        if (Number.isFinite(q) && Number.isFinite(a1) && N > 0) {
          const sn = Math.abs(q - 1) < 1e-12 ? a1 * N : a1 * (1 - Math.pow(q, N)) / (1 - q);
          return buildAnswerPlan(sn, {
            widgetType, choices, roundingDecimals: roundDec,
            steps: [
              `Cấp số nhân có $u_1 = ${a1}$, công bội $q = ${q}$, $n = ${N}$.`,
              `$S_{${N}} = ${a1} \\cdot \\frac{1 - (${q})^{${N}}}{1 - (${q})} = ${roundHalfUpNumber(sn, roundDec ?? 4)}$.`
            ]
          });
        }
      }

      // Pattern 2: Word problem ("Ngày đầu tiên ... $18$ km", "$120$ khách hàng ... vào ngày khai trương", "$20\text{ m}$ ... sau 10 lần đu", OR symbolic formula in `n`!)
      const initAfterM = norm.match(/(?:đầu tiên|thứ nhất|ban đầu|năm đầu|tuần đầu|lần đầu|tháng đầu|khai trương)[^.\n]*?\$([+-]?\d+(?:\.\d+)?)(?:\s*\\(?:text|mathrm)\{[^}]*\})?\$/i);
      const initBeforeM = norm.match(/\$([+-]?\d+(?:\.\d+)?)(?:\s*\\(?:text|mathrm)\{[^}]*\})?\$[^.\n]{0,65}?(?:vào ngày khai trương|ngày đầu tiên|lần đầu tiên|ban đầu)/i);
      const initM = isAskFirstTerm ? null : (initAfterM || initBeforeM);
      const qWord = extractWordRatio();

      // Pattern 2a: Symbolic radio choice in `n` (Note #25: `Biểu thức nào dưới đây biểu diễn đúng tổng ... sau n lần đu?`)
      if (initM && Number.isFinite(qWord) && widgetType === 'radio' && choices.length >= 2 &&
          choices.some((c) => /\bn\b/.test(normT11Latex(c.content || c.latex || '')))) {
        const a1 = Number(initM[1]);
        const testNs = [1, 2, 3, 5];
        for (let i = 0; i < choices.length; i++) {
          const cn = normT11Latex(choices[i].content || choices[i].latex || '')
            .replace(/\\(?:text|mathrm)\s*\{[^}]*\}/g, '')
            .replace(/\$/g, '')
            .replace(/^[a-zA-Z](?:_n|\(n\))?\s*=\s*/, '')
            .trim();
          if (!cn) continue;
          const ast = parseLatexToAST(cn);
          const okAll = testNs.every((nv) => {
            const expected = Math.abs(qWord - 1) < 1e-12 ? a1 * nv : a1 * (1 - Math.pow(qWord, nv)) / (1 - qWord);
            const got = evalAST(ast, { n: nv });
            return Number.isFinite(got) && Math.abs(got - expected) <= 1e-3 * Math.max(1, Math.abs(expected));
          });
          if (okAll) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: i,
              steps: [
                `Tổng độ dài quãng đường sau $n$ lần là tổng cấp số nhân có $u_1 = ${a1}$, công bội $q = ${qWord}$.`,
                `$S_n = ${a1} \\cdot \\frac{1 - ${qWord}^n}{1 - ${qWord}}$ → khớp với ${choices[i].content}.`
              ]
            };
          }
        }
      }

      // Pattern 2b: Numeric word problem for specific N
      const stepCountM =
        norm.match(/(?:cuối\s*(?:ngày|tuần|tháng|năm|giờ|lần)\s*thứ|trong\s*vòng|trong|sau)\s*\$?(\d+)\$?\s*(?:ngày|tuần|tháng|năm|giờ|lần)/i) ||
        norm.match(/(?:cuối\s*(?:ngày|tuần|tháng|năm|giờ|lần)\s*thứ|trong\s*vòng|sau|tổng.*trong)\s*\$?(\d+)\$?/i);
      if (initM && stepCountM && Number.isFinite(qWord)) {
        const a1 = Number(initM[1]);
        const N = parseInt(stepCountM[1], 10);
        if (Number.isFinite(a1) && N > 0) {
          const sn = Math.abs(qWord - 1) < 1e-12 ? a1 * N : a1 * (1 - Math.pow(qWord, N)) / (1 - qWord);
          return buildAnswerPlan(sn, {
            widgetType, choices, roundingDecimals: roundDec,
            steps: [
              `Bài toán là tổng $n = ${N}$ số hạng đầu của cấp số nhân với $u_1 = ${a1}$, công bội $q = ${qWord}$.`,
              `$S_{${N}} = ${a1} \\cdot \\frac{1 - ${qWord}^{${N}}}{1 - ${qWord}} \\approx ${roundHalfUpNumber(sn, roundDec ?? 4)}$.`
            ]
          });
        }
      }
    }

    return null;
  }

  // =========================================================================
  // 6. CHAPTER 3 SOLVER — Mẫu số liệu ghép nhóm (Mean, Median, Quartiles, Mode)
  // =========================================================================
  function parseGroupedDataTable(rawContent) {
    const norm = normT11Latex(rawContent);
    const groups = [];
    const lines = norm.split(/\r?\n/);
    // 1. Vertical grouped table: `| [a ; b) | freq |` (works both multi-line AND flattened single-line!)
    const globalRowRe = /\[\s*([+-]?\d+(?:\.\d+)?)\s*[;,–-]\s*([+-]?\d+(?:\.\d+)?)\s*[\)\]]\s*\$?\s*\|\s*\$?\s*(\d+(?:\.\d+)?)\s*\$?/g;
    for (const m of norm.matchAll(globalRowRe)) {
      groups.push({ lo: Number(m[1]), hi: Number(m[2]), freq: Number(m[3]) });
    }
    if (groups.length >= 2) return groups;

    // 2. Horizontal grouped table: Row 1 has `[a; b)` cells, Row 2 has frequency cells
    const tblRows = lines.filter((l) => l.includes('|') && !/^[\s|:-]+$/.test(l)).map((l) => l.split('|').map((c) => c.trim()).filter(Boolean));
    for (let r = 0; r < tblRows.length - 1; r++) {
      const ivs = tblRows[r].map((cell) => {
        const m = cell.match(/\[\s*([+-]?\d+(?:\.\d+)?)\s*[;,–-]\s*([+-]?\d+(?:\.\d+)?)\s*[\)\]]/);
        return m ? { lo: Number(m[1]), hi: Number(m[2]) } : null;
      });
      const validIvCount = ivs.filter(Boolean).length;
      if (validIvCount >= 2) {
        const freqs = tblRows[r + 1];
        for (let c = 0; c < ivs.length && c < freqs.length; c++) {
          if (!ivs[c]) continue;
          const fv = parseNumberLatex(freqs[c]);
          if (Number.isFinite(fv)) groups.push({ lo: ivs[c].lo, hi: ivs[c].hi, freq: fv });
        }
        if (groups.length >= 2) return groups;
      }
    }
    return null;
  }

  function solveCh3GroupedStatistics(rawContent, choices, slug, widgetType) {
    const groups = parseGroupedDataTable(rawContent);
    if (!groups) return null;
    const lc = rawContent.toLowerCase();
    const n = groups.reduce((acc, g) => acc + g.freq, 0);
    if (n <= 0) return null;
    const roundDec = detectRoundingDecimals(rawContent);

    const computeQuantile = (fracPos) => {
      const target = n * fracPos;
      let cum = 0, p = 0;
      for (let i = 0; i < groups.length; i++) {
        if (cum + groups[i].freq >= target) { p = i; break; }
        cum += groups[i].freq;
      }
      const g = groups[p];
      const h = g.hi - g.lo;
      return { val: g.lo + ((target - cum) / g.freq) * h, g, cum, h, target };
    };

    // 3.0 Interquartile range (Khoảng tứ phân vị \Delta_Q = Q_3 - Q_1)
    if (/khoảng tứ phân vị|\\delta_q|iqr/i.test(lc)) {
      const q1 = computeQuantile(0.25);
      const q3 = computeQuantile(0.75);
      const iqr = q3.val - q1.val;
      return buildAnswerPlan(iqr, {
        widgetType, choices, roundingDecimals: roundDec,
        steps: [
          `Tính $Q_1 = ${roundHalfUpNumber(q1.val, 4)}$ (nhóm $[${q1.g.lo}; ${q1.g.hi})$) và $Q_3 = ${roundHalfUpNumber(q3.val, 4)}$ (nhóm $[${q3.g.lo}; ${q3.g.hi})$).`,
          `Khoảng tứ phân vị: $\\Delta_Q = Q_3 - Q_1 = ${roundHalfUpNumber(iqr, roundDec ?? 4)}$.`
        ]
      });
    }

    // 3.1 Mean (Số trung bình cộng)
    if (slug === 'mean-of-grouped-data' || /trung bình/i.test(lc)) {
      let weightedSum = 0;
      const parts = [];
      for (const g of groups) {
        const mid = (g.lo + g.hi) / 2;
        weightedSum += mid * g.freq;
        parts.push(`${mid}\\cdot${g.freq}`);
      }
      const mean = weightedSum / n;
      const steps = [
        `Tổng cỡ mẫu: $n = ${groups.map((g) => g.freq).join(' + ')} = ${n}$.`,
        `Giá trị đại diện mỗi nhóm $c_i = \\frac{a_i+b_i}{2}$: $\\bar{x} = \\frac{${parts.join(' + ')}}{${n}} = \\frac{${weightedSum}}{${n}} = ${roundHalfUpNumber(mean, roundDec ?? 4)}$.`
      ];
      const exactPlan = buildAnswerPlan(mean, { widgetType, choices, roundingDecimals: roundDec, steps });
      if (exactPlan) return exactPlan;
      if (widgetType === 'radio' && choices.length >= 2) {
        const parsedCh = choices
          .map((c, idx) => {
            const m = normT11Latex(c.content || c.text || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/);
            return m ? { idx, val: Number(m[0]), diff: Math.abs(Number(m[0]) - mean) } : null;
          })
          .filter(Boolean)
          .sort((a, b) => a.diff - b.diff);
        if (parsedCh.length >= 2 && parsedCh[0].diff <= 0.55 && parsedCh[0].diff < parsedCh[1].diff - 0.08) {
          steps.push(`Làm tròn gần nhất với các phương án → chọn ${choices[parsedCh[0].idx].content}.`);
          return { ok: true, action: 'radio', choiceIndex: parsedCh[0].idx, steps };
        }
      }
      return null;
    }

    // 3.2 Mode (Mốt hoặc Nhóm chứa mốt)
    if (slug === 'mode-of-grouped-data' || /\bmốt\b|mode/i.test(lc)) {
      let bestIdx = 0;
      for (let i = 1; i < groups.length; i++) {
        if (groups[i].freq > groups[bestIdx].freq) bestIdx = i;
      }
      const g = groups[bestIdx];
      if (/nhóm chứa mốt/i.test(lc) && widgetType === 'radio' && choices.length >= 2) {
        const idx = choices.findIndex((c) => new RegExp(`\\[\\s*${g.lo}\\s*[;,–-]\\s*${g.hi}\\s*[\\)\\]]`).test(normT11Latex(c.content || '')));
        if (idx !== -1) {
          return { ok: true, action: 'radio', choiceIndex: idx, steps: [`Nhóm có tần số lớn nhất ($m = ${g.freq}$) là $[${g.lo}; ${g.hi})$.`] };
        }
      }
      const mm = g.freq;
      const mPrev = bestIdx > 0 ? groups[bestIdx - 1].freq : 0;
      const mNext = bestIdx < groups.length - 1 ? groups[bestIdx + 1].freq : 0;
      const h = g.hi - g.lo;
      const mo = g.lo + ((mm - mPrev) / ((mm - mPrev) + (mm - mNext))) * h;
      const steps = [
        `Nhóm chứa mốt là nhóm có tần số lớn nhất: $[${g.lo}; ${g.hi})$ với $m_m = ${mm}$, $m_{m-1} = ${mPrev}$, $m_{m+1} = ${mNext}$, độ dài $h = ${h}$.`,
        `Áp dụng công thức KNTT: $M_o = ${g.lo} + \\frac{${mm}-${mPrev}}{(${mm}-${mPrev})+(${mm}-${mNext})} \\cdot ${h} = ${roundHalfUpNumber(mo, roundDec ?? 4)}$.`
      ];
      return buildAnswerPlan(mo, { widgetType, choices, roundingDecimals: roundDec, steps });
    }

    // 3.3 Median / Quartiles (Trung vị M_e, Tứ phân vị Q_1, Q_2, Q_3)
    if (slug === 'median-of-grouped-data' || /trung vị|tứ phân vị|q_?[123]|median|quartile/i.test(lc)) {
      let fracPos = 0.5, label = 'M_e';
      if (/q_?1|tứ phân vị thứ nhất/i.test(lc)) { fracPos = 0.25; label = 'Q_1'; }
      else if (/q_?3|tứ phân vị thứ ba/i.test(lc)) { fracPos = 0.75; label = 'Q_3'; }
      else if (/q_?2|tứ phân vị thứ hai/i.test(lc)) { fracPos = 0.5; label = 'Q_2'; }
      const { val, g, cum, h, target } = computeQuantile(fracPos);
      if (/nhóm chứa (?:trung vị|tứ phân vị)/i.test(lc) && widgetType === 'radio' && choices.length >= 2) {
        const idx = choices.findIndex((c) => new RegExp(`\\[\\s*${g.lo}\\s*[;,–-]\\s*${g.hi}\\s*[\\)\\]]`).test(normT11Latex(c.content || '')));
        if (idx !== -1) {
          return { ok: true, action: 'radio', choiceIndex: idx, steps: [`Với vị trí $${target}$, nhóm đầu tiên có tần số tích lũy $\\ge ${target}$ là $[${g.lo}; ${g.hi})$.`] };
        }
      }
      const steps = [
        `Tổng cỡ mẫu $n = ${n}$, vị trí ${fracPos === 0.5 ? '$\\frac{n}{2}$' : `$${fracPos}n$`} $= ${target}$.`,
        `Nhóm chứa $${label}$ là $[${g.lo}; ${g.hi})$ với tần số tích lũy trước đó $C_{p-1} = ${cum}$, $m_p = ${g.freq}$, độ dài $h = ${h}$.`,
        `$${label} = ${g.lo} + \\frac{${target} - ${cum}}{${g.freq}} \\cdot ${h} = ${roundHalfUpNumber(val, roundDec ?? 4)}$.`
      ];
      return buildAnswerPlan(val, { widgetType, choices, roundingDecimals: roundDec, steps });
    }

    return null;
  }

  // =========================================================================
  // 7. CHAPTER 4 & 7 SOLVER — Hình học không gian (Points/Lines/Planes & 3D Pythagore)
  // =========================================================================
  function solveCh4AndCh7Geometry3D(rawContent, choices, multipleSelect, slug, widgetType, info) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();
    const gdGeom =
      (info.graphieData?.isVectorGraph ? info.graphieData : null) ||
      info.vectorGraph ||
      (Array.isArray(info.vectorGraphs) && info.vectorGraphs[0]) ||
      info.graphieData ||
      null;

    // 4.1 Points, Lines & Planes (`points_lines_and_planes`)
    if (slug === 'points_lines_and_planes' || /gọi tên đường thẳng|gọi tên mặt phẳng|điểm thẳng hàng|đồng phẳng/i.test(lc)) {
      if (choices.length >= 2) {
        // Naming a line: check exact vector collinearity with line \ell FIRST (supports BOTH `\overleftrightarrow{AM}` AND bare `${AM}`!)
        if (/gọi tên đường thẳng/i.test(lc)) {
          const ptsOnEllArr = gdGeom?.geometry?.linePointsByLabel?.l || gdGeom?.linePoints || null;
          const extractLinePair = (rawC) => {
            const c = String(rawC || '');
            const arrowM = c.match(/\\overleftrightarrow\s*\{\s*([A-Z])\s*([A-Z])\s*\}/);
            if (arrowM) return { a: arrowM[1], b: arrowM[2], hasArrow: true };
            // Also match bare `${AM}`, `$AM$`, `AM`, or `đường thẳng AM` (NOT ray \overrightarrow or 3-letter names!)
            if (/\\overrightarrow|\\overline|tia|đoạn thẳng|mặt phẳng/i.test(c)) return null;
            const bareM = c.replace(/\$|\{|\}|\s+/g, '').match(/^([A-Z])([A-Z])$/);
            if (bareM) return { a: bareM[1], b: bareM[2], hasArrow: false };
            return null;
          };

          if (Array.isArray(ptsOnEllArr) && ptsOnEllArr.length >= 2 && gdGeom?.geometry?.linePointsByLabel?.l) {
            const ptsOnEll = new Set(ptsOnEllArr);
            const matched = [];
            for (let i = 0; i < choices.length; i++) {
              const pair = extractLinePair(choices[i].content || choices[i].latex || choices[i].text);
              if (pair && pair.a !== pair.b && ptsOnEll.has(pair.a) && ptsOnEll.has(pair.b)) {
                matched.push(i);
              }
            }
            if (matched.length > 0) {
              return multipleSelect
                ? {
                    ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0],
                    steps: [`Đường thẳng $\\ell$ đi qua các điểm thẳng hàng: ${ptsOnEllArr.join(', ')} → chọn ${matched.map((i) => choices[i].content).join(', ')}.`]
                  }
                : {
                    ok: true, action: 'radio', choiceIndex: matched[0],
                    steps: [`Đường thẳng $\\ell$ đi qua các điểm thẳng hàng: ${ptsOnEllArr.join(', ')} → chọn ${choices[matched[0]].content}.`]
                  };
            }
          }

          const validIdxs = [];
          for (let i = 0; i < choices.length; i++) {
            const c = String(choices[i].content || choices[i].latex || '');
            if (/\\overleftrightarrow\s*\{\s*[A-Z]{2}\s*\}/.test(c)) {
              validIdxs.push(i);
            }
          }
          if (validIdxs.length === 1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: validIdxs[0],
              steps: [
                'Ký hiệu chuẩn để gọi tên một đường thẳng là dùng ĐÚNG 2 điểm nằm trên đường thẳng đó với mũi tên hai chiều phía trên ($\\overleftrightarrow{AB}$).',
                `Đáp án đúng duy nhất có ký hiệu chuẩn là ${choices[validIdxs[0]].content}.`
              ]
            };
          }
        }
        // Naming a plane: 3 non-collinear points inside `planePoints`!
        if (/gọi tên mặt phẳng/i.test(lc)) {
          const planePtsArr = gdGeom?.geometry?.planePoints || null;
          const linePtsSet = new Set(gdGeom?.geometry?.linePointsByLabel?.l || []);
          if (Array.isArray(planePtsArr) && planePtsArr.length >= 3) {
            const planeSet = new Set(planePtsArr);
            const matched = [];
            for (let i = 0; i < choices.length; i++) {
              const c = String(choices[i].content || choices[i].text || '');
              const pm = c.match(/(?:mặt phẳng\s*|\()([A-Z])\s*([A-Z])\s*([A-Z])\b/i) || c.replace(/\$|\{|\}|\s+/g, '').match(/^([A-Z])([A-Z])([A-Z])$/);
              if (!pm) continue;
              const letters = [pm[1], pm[2], pm[3]];
              const uniq = new Set(letters);
              if (uniq.size !== 3) continue;
              const allInPlane = letters.every((l) => planeSet.has(l));
              const allCollinear = linePtsSet.size >= 3 && letters.every((l) => linePtsSet.has(l));
              if (allInPlane && !allCollinear) matched.push(i);
            }
            if (matched.length > 0) {
              return multipleSelect
                ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps: [`Các điểm thuộc mặt phẳng là {${planePtsArr.join(', ')}} và 3 điểm phải không thẳng hàng → chọn ${matched.map((i) => choices[i].content).join(', ')}.`] }
                : { ok: true, action: 'radio', choiceIndex: matched[0], steps: [`Các điểm thuộc mặt phẳng là {${planePtsArr.join(', ')}} và 3 điểm phải không thẳng hàng → chọn ${choices[matched[0]].content}.`] };
            }
          }
          const validIdxs = [];
          for (let i = 0; i < choices.length; i++) {
            const c = String(choices[i].content || choices[i].text || '');
            if (/mặt phẳng\s*[A-Z]{3}\b|\([A-Z]{3}\)/i.test(c)) validIdxs.push(i);
          }
          if (validIdxs.length === 1) {
            return { ok: true, action: 'radio', choiceIndex: validIdxs[0], steps: ['Mặt phẳng được xác định bởi 3 điểm không thẳng hàng.'] };
          }
        }

        // Yes/No Collinear & Coplanar questions (`Các điểm A, G, C có thẳng hàng không?` / `Ba điểm $A, M$ và $I$ có đồng phẳng hay không?`)
        const isYesChoice = (c) => /^\s*(?:có|yes)(?=$|\s|[.,!?:;])/i.test(String(c.content || c.text || '').trim());
        const isNoChoice = (c) => /^\s*(?:không|no)(?=$|\s|[.,!?:;])/i.test(String(c.content || c.text || '').trim());
        if (/thẳng hàng|đồng phẳng/i.test(lc) && choices.some(isYesChoice) && choices.some(isNoChoice)) {
          const linePtsSet = new Set(gdGeom?.geometry?.linePointsByLabel?.l || []);
          const planePtsSet = new Set(gdGeom?.geometry?.planePoints || []);
          const allPtsSet = new Set((gdGeom?.geometry?.points || []).map((p) => p.name));
          // Extract queried point letters (handles `$A, M$ và $I$` as well as `$A$, $B$, $C$`!)
          const qSent = rawContent.split(/\n/).filter((l) => /thẳng hàng|đồng phẳng/i.test(l)).join(' ') || rawContent;
          const qClean = qSent
            .replace(/\\mathcal\{[A-Z]\}/g, '')
            .replace(/\$/g, ' ')
            .replace(/^\s*\*?\*?\s*(?:Các|Ba|Bốn|Hai|Những)\s+/i, '');
          const queriedPts = Array.from(new Set(
            Array.from(qClean.matchAll(/(?<![a-zA-ZÀ-ỹ])([A-Z])(?![a-zA-ZÀ-ỹ])/g))
              .map((m) => m[1])
              .filter((ch) => allPtsSet.size === 0 ? true : allPtsSet.has(ch))
          ));

          if (queriedPts.length >= 2) {
            let answerYes = null;
            let explain = '';
            if (/thẳng hàng/i.test(lc) && !/đồng phẳng/i.test(lc)) {
              if (queriedPts.length <= 2) {
                answerYes = true;
                explain = 'Hai điểm bất kỳ luôn thẳng hàng.';
              } else if (linePtsSet.size >= 3) {
                answerYes = queriedPts.every((p) => linePtsSet.has(p));
                explain = answerYes
                  ? `Các điểm ${queriedPts.join(', ')} đều cùng nằm trên đường thẳng $\\ell$ → Có thẳng hàng.`
                  : `Đường thẳng $\\ell$ chỉ đi qua {${Array.from(linePtsSet).join(', ')}} nên các điểm ${queriedPts.join(', ')} KHÔNG thẳng hàng.`;
              }
            } else if (/đồng phẳng/i.test(lc)) {
              if (queriedPts.length <= 3) {
                answerYes = true;
                explain = 'Ba điểm bất kỳ trong không gian luôn đồng phẳng.';
              } else if (planePtsSet.size >= 3) {
                const allInPlane = queriedPts.every((p) => planePtsSet.has(p));
                const colCount = queriedPts.filter((p) => linePtsSet.has(p)).length;
                // 4 points where 3 are collinear ALWAYS define a single plane!
                answerYes = allInPlane || (queriedPts.length === 4 && colCount >= 3);
                explain = answerYes
                  ? `Các điểm ${queriedPts.join(', ')} cùng thuộc một mặt phẳng → Có đồng phẳng.`
                  : `Điểm nằm ngoài mặt phẳng nên tập điểm ${queriedPts.join(', ')} KHÔNG đồng phẳng.`;
              }
            }
            if (answerYes !== null) {
              const idx = choices.findIndex((c) => answerYes ? isYesChoice(c) : isNoChoice(c));
              if (idx !== -1) {
                return { ok: true, action: 'radio', choiceIndex: idx, steps: [explain] };
              }
            }
          }
        }
      }
    }

    // 7.1 3D Pythagorean Theorem (`pythagorean-theorem-in-3d`)
    if (slug === 'pythagorean-theorem-in-3d' || (/hình hộp chữ nhật|hình lập phương|hình chóp|hình nón|hình trụ|hình lăng trụ/i.test(lc) && /pythagore|đường chéo|trung đoạn|chiều cao|đường sinh|tìm\s*\$?[a-z]\$?/i.test(lc))) {
      const explicitRound = detectRoundingDecimals(rawContent);
      const roundDec = widgetType === 'expression' ? explicitRound : (explicitRound ?? 1);
      // Extract numeric dimensions from text or graphieData.numericLabels
      const gd = gdGeom;
      let nums = [];
      if (gd && Array.isArray(gd.numericLabels) && gd.numericLabels.length >= 2) {
        nums = gd.numericLabels.map((x) => Number(x.val ?? x.value)).filter((v) => Number.isFinite(v) && v > 0);
      }
      if (nums.length < 2) {
        // Fallback: extract numbers from alt-text or prose
        const srcTxt = (info.graphAlts || []).join(' ') + ' ' + norm;
        nums = Array.from(srcTxt.matchAll(/\b(\d+(?:\.\d+)?)\s*(?:cm|m|dm|mm|in|ft)?\b/gi))
          .map((m) => Number(m[1]))
          .filter((v) => Number.isFinite(v) && v > 0 && v < 1000);
      }
      if (nums.length >= 3 && /hình hộp chữ nhật|rectangular prism/i.test(lc)) {
        const sorted = [...nums].slice(0, 3).sort((a, b) => a - b);
        const askDiagonal = /đường chéo|diagonal|\bd\b/i.test(lc) && !/tìm\s*\$?h\$?/i.test(lc);
        let ans;
        if (askDiagonal) {
          ans = Math.sqrt(sorted[0] ** 2 + sorted[1] ** 2 + sorted[2] ** 2);
        } else {
          // Largest number is the 3D space diagonal d, other two are base edges a, b -> h = sqrt(d^2 - a^2 - b^2)
          const rad = sorted[2] ** 2 - sorted[0] ** 2 - sorted[1] ** 2;
          ans = rad > 0 ? Math.sqrt(rad) : Math.sqrt(sorted[0] ** 2 + sorted[1] ** 2 + sorted[2] ** 2);
        }
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression',
          steps: [
            `Áp dụng định lý Pythagore trong không gian cho hình hộp chữ nhật: $d^2 = a^2 + b^2 + h^2$.`,
            `Tính toán thu được kết quả $\\approx ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`
          ]
        });
      }
      if (nums.length >= 1 && /hình lập phương|cube/i.test(lc)) {
        const a = nums[0];
        // Only divide by sqrt(3) when prompt explicitly gives the diagonal and asks for the edge length!
        const askEdgeFromDiag =
          /(?:tính|tìm)[^.\n]*(?:độ dài\s*)?(?:cạnh|\ba\b|\bs\b)/i.test(lc) &&
          /(?:đường chéo[^.\n]*(?:bằng|là|=)\s*\$?\d|\bd\s*=\s*\d)/i.test(lc);
        const ans = askEdgeFromDiag ? a / Math.sqrt(3) : a * Math.sqrt(3);
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression' && explicitRound === null,
          steps: [
            askEdgeFromDiag
              ? `Hình lập phương có đường chéo không gian $d = ${a}$ nên cạnh $a = \\frac{${a}}{\\sqrt{3}} \\approx ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`
              : `Hình lập phương cạnh $a = ${a}$ có đường chéo không gian $d = a\\sqrt{3} = ${a}\\sqrt{3} \\approx ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`
          ]
        });
      }
      if (nums.length >= 2 && /hình nón|cone/i.test(lc)) {
        const [a, b] = [...nums].slice(0, 2).sort((x, y) => x - y);
        const askHeightOrRadius = /(?:tính|tìm)[^.\n]*(?:chiều cao|\bh\b|bán kính|\br\b)/i.test(lc);
        const askSlant = !askHeightOrRadius && /(?:tính|tìm)[^.\n]*(?:đường sinh|slant|\bl\b)/i.test(lc);
        const ans = askSlant ? Math.sqrt(a * a + b * b) : Math.sqrt(Math.max(0, b * b - a * a));
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression' && explicitRound === null,
          steps: [`Áp dụng định lý Pythagore trong hình nón $l^2 = h^2 + r^2$ → kết quả $= ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`]
        });
      }
      if (nums.length >= 2 && /hình chóp|pyramid/i.test(lc)) {
        const prose = norm.replace(/\$/g, '');
        const baseM = prose.match(/(?:độ dài|chiều dài)\s*cạnh đáy[^.,;\n]*?(?:bằng|là)\s*(\d+(?:\.\d+)?)/i);
        const slantM = prose.match(/(?:chiều cao|đường cao)(?:\s+của)?\s+mặt bên[^.,;\n]*?(?:bằng|là)\s*(\d+(?:\.\d+)?)/i) ||
          prose.match(/trung đoạn[^.,;\n]*?(?:bằng|là)\s*(\d+(?:\.\d+)?)/i);
        const proseNoSlant = prose.replace(/(?:chiều cao|đường cao)(?:\s+của)?\s+mặt bên[^.,;\n]*?(?:bằng|là)\s*\d+(?:\.\d+)?/gi, '');
        const heightM = proseNoSlant.match(/chiều cao\s*(?:của\s+(?:hình chóp|chóp)\s*)?(?:bằng|là)\s*(\d+(?:\.\d+)?)/i);
        const askSec = lc.match(/(?:tính|tìm|hỏi)[\s\S]*$/i)?.[0] || lc;
        const askBase = /(?:chiều dài|độ dài)\s*cạnh đáy|\bb\b\s*\(chiều dài/i.test(askSec);
        const askHeight = !askBase && /(?:chiều cao của hình chóp|chiều cao hình chóp|\bh\b\s*\(chiều cao|thể tích|\bh\b\s*bằng)/i.test(askSec);
        const askSlant = !askBase && !askHeight && /trung đoạn|đường cao mặt bên|chiều cao[^.\n]*mặt bên|độ dài cạnh bên|slant|\bl\b|\bs\b/i.test(askSec);

        if (slantM && heightM && askBase) {
          const slant = Number(slantM[1]), height = Number(heightM[1]);
          if (slant <= height) return null;
          const halfBase = Math.sqrt(slant * slant - height * height);
          return buildAnswerPlan(2 * halfBase, { widgetType, choices, roundingDecimals: explicitRound,
            steps: [`Tam giác vuông qua đỉnh, tâm đáy và trung điểm cạnh đáy có $(b/2)^2+h^2=l^2$.`,
              `$b=2\\sqrt{${slant}^2-${height}^2}=${roundHalfUpNumber(2 * halfBase, explicitRound ?? 4)}$.`] });
        }
        if (baseM && slantM && askHeight) {
          const base = Number(baseM[1]), slant = Number(slantM[1]);
          const halfBase = base / 2;
          if (slant > halfBase) {
            const hVal = Math.sqrt(slant * slant - halfBase * halfBase);
            return buildAnswerPlan(hVal, {
              widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression' && explicitRound === null,
              steps: [
                `Tam giác vuông có cạnh huyền là trung đoạn $l = ${slant}$, nửa cạnh đáy $b/2 = ${halfBase}$.`,
                `$h = \\sqrt{${slant}^2 - ${halfBase}^2} = \\sqrt{${slant * slant - halfBase * halfBase}} \\approx ${roundHalfUpNumber(hVal, roundDec ?? 4)}$.`
              ]
            });
          }
        }
        if (baseM && heightM && askSlant) {
          const base = Number(baseM[1]), height = Number(heightM[1]);
          const halfBase = base / 2;
          const sVal = Math.hypot(height, halfBase);
          return buildAnswerPlan(sVal, {
            widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression' && explicitRound === null,
            steps: [
              `Tam giác vuông có chiều cao $h = ${height}$, nửa cạnh đáy $b/2 = ${halfBase}$.`,
              `$l = \\sqrt{${height}^2 + ${halfBase}^2} = \\sqrt{${height * height + halfBase * halfBase}} \\approx ${roundHalfUpNumber(sVal, roundDec ?? 4)}$.`
            ]
          });
        }
        const [n1, n2] = nums;
        const halfBase = n1 / 2;
        const ans = askSlant
          ? Math.sqrt(n2 * n2 + halfBase * halfBase)
          : (n2 > halfBase ? Math.sqrt(n2 * n2 - halfBase * halfBase) : Math.sqrt(n1 * n1 + n2 * n2));
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression' && explicitRound === null,
          steps: [`Áp dụng định lý Pythagore cho hình chóp tứ giác đều → kết quả $= ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`]
        });
      }
      if (nums.length >= 2 && /hình lăng trụ|triangular prism|tam giác cân/i.test(lc)) {
        const prose = norm.replace(/\$/g, '');
        const baseM = prose.match(/chiều dài của mặt đang úp xuống\s*(?:là|bằng)\s*(\d+(?:\.\d+)?)/i);
        const altitudeM = prose.match(/chiều cao của mặt đáy tam giác[^.,;]*?bằng\s*(\d+(?:\.\d+)?)/i);
        if (baseM && altitudeM && /(?:cạnh|mặt bên)\s*\$?s\$?/i.test(norm)) {
          const b = Number(baseM[1]), h = Number(altitudeM[1]);
          return buildAnswerPlan(Math.hypot(h, b / 2), { widgetType, choices, roundingDecimals: roundDec,
            steps: [`Mặt cắt tam giác có nửa đáy $${b}/2=${b / 2}$ và chiều cao $${h}$; chiều rộng lăng trụ không tham gia tam giác này.`,
              `$s^2=${h}^2+(${b}/2)^2$; $s=${roundHalfUpNumber(Math.hypot(h, b / 2), roundDec ?? 4)}$.`] });
        }
        // On triangular prism cross-section: lower-y label is full base `b`, highest-y label is slant edge `s` or altitude `h`
        let base = nums[0], upperVal = nums[1];
        if (gd && Array.isArray(gd.numericLabels) && gd.numericLabels.length >= 2) {
          const byY = [...gd.numericLabels].sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
          base = Number(byY[0].val ?? byY[0].value);
          upperVal = Number(byY[byY.length - 1].val ?? byY[byY.length - 1].value);
        }
        const halfBase = base / 2;
        const askSlant = /chiều cao mặt bên|cạnh bên|\bs\b|slant/i.test(lc) && !/chiều cao\s*\$?h\$?/i.test(lc);
        const ans = askSlant
          ? Math.sqrt(halfBase * halfBase + upperVal * upperVal)
          : (upperVal > halfBase ? Math.sqrt(upperVal * upperVal - halfBase * halfBase) : Math.sqrt(halfBase * halfBase + upperVal * upperVal));
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: roundDec, allowRadical: widgetType === 'expression' && explicitRound === null,
          steps: [
            `Mặt cắt là tam giác cân đáy $b = ${base}$ (nửa đáy $= ${halfBase}$) và cạnh/chiều cao còn lại $= ${upperVal}$.`,
            askSlant
              ? `Áp dụng định lý Pythagore: $s = \\sqrt{${halfBase}^2 + ${upperVal}^2} \\approx ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`
              : `Áp dụng định lý Pythagore: $h = \\sqrt{${upperVal}^2 - ${halfBase}^2} \\approx ${roundHalfUpNumber(ans, roundDec ?? 4)}$.`
          ]
        });
      }
    }

    return null;
  }

  // =========================================================================
  // 8. CHAPTER 5 SOLVER — Giới hạn & Hàm số liên tục (25 exercises!)
  // =========================================================================
  function parseLimitTarget(norm) {
    // Handles nested braces like \lim_{x \to -1^{{+}}}, \lim_{x \to 4^{{}}}, \underset{x \to +\infty}{\mathop{\lim}}
    const headM = norm.match(/(?:\\lim(?:\s*\\limits)?\s*_|\\underset\s*)/);
    if (!headM) return null;
    const sub = readBraced(norm, headM.index + headM[0].length);
    const arrowM = sub.content.match(/^\s*([a-zA-Z])\s*(?:\\to|\\rightarrow|→)\s*([\s\S]+)$/);
    if (!arrowM) return null;
    const variable = arrowM[1];
    let targetRaw = arrowM[2].trim();
    let dir = 'both'; // 'left' | 'right' | 'both' | '+inf' | '-inf'
    let a = NaN;
    if (/-\s*\\infty|-\s*∞/.test(targetRaw)) {
      dir = '-inf'; a = -Infinity;
    } else if (/\\infty|∞/.test(targetRaw)) {
      dir = '+inf'; a = Infinity;
    } else {
      // Strip empty exponent ^{{}} or ^{}
      targetRaw = targetRaw.replace(/\^\s*\{+\s*\}+$/g, '').trim();
      if (/\^\s*\{*\s*\+\s*\}*$/.test(targetRaw)) {
        dir = 'right';
        targetRaw = targetRaw.replace(/\^\s*\{*\s*\+\s*\}*$/, '').trim();
      } else if (/\^\s*\{*\s*-\s*\}*$/.test(targetRaw)) {
        dir = 'left';
        targetRaw = targetRaw.replace(/\^\s*\{*\s*-\s*\}*$/, '').trim();
      }
      a = evalExprT11(targetRaw, {});
    }

    let after = norm.slice(sub.next);
    after = after.replace(/^\s*\{\s*\\mathop\s*\{\s*\\lim\s*\}\s*\}/, '').trim();
    const exprM = after.match(/^([^\n$?]+)/);
    let expr = exprM ? exprM[1].replace(/\.\s*$/, '').replace(/\s+với\b[\s\S]*$/i, '').replace(/=\s*$/, '').trim() : '';
    return { variable, targetRaw, dir, a, expr };
  }

  function extractNamedFunctionsT11(norm) {
    const fns = {};
    // 1. Piecewise \begin{cases}...\end{cases}
    const pwM = norm.match(/([a-zA-Z])\s*\(\s*([a-zA-Z])\s*\)\s*=\s*\\begin\{cases\}([\s\S]*?)\\end\{cases\}/);
    if (pwM) {
      const name = pwM[1], v = pwM[2];
      const rows = pwM[3].split(/\\\\/).map((r) => r.trim()).filter(Boolean);
      const branches = [];
      for (const row of rows) {
        const parts = row.split('&');
        if (parts.length < 2) continue;
        const expr = parts[0].replace(/,\s*$/, '').trim();
        const cond = parts.slice(1).join(' ').replace(/\\text\s*\{[^}]*\}/g, ' ').trim();
        const ast = parseLatexToAST(expr);
        branches.push({ expr, ast, cond, test: buildCondTester(cond, v) });
      }
      fns[name] = { type: 'piecewise', varName: v, branches };
    }
    // 2. Standard function definitions f(x) = ...
    for (const m of norm.matchAll(/([fghkp])\s*\(\s*([a-z])\s*\)\s*=\s*([^\n$,;?]+?)(?=\$|\\\\|\n|,|\.|;|\?|\\end|$)/g)) {
      const name = m[1], v = m[2], expr = m[3].trim();
      if (fns[name] || expr.includes('\\begin{cases}') || !expr) continue;
      fns[name] = { type: 'expr', varName: v, expr, ast: parseLatexToAST(expr) };
    }
    return fns;
  }

  function buildCondTester(condRaw, v = 'x') {
    const c = condRaw
      .replace(/\$/g, '')
      .replace(/\\leq|\\le\b/g, '<=')
      .replace(/\\geq|\\ge\b/g, '>=')
      .replace(/\\neq|\\ne\b/g, '!=')
      .replace(/\s+/g, ' ')
      .trim();
    // Replace target variable token with placeholder X for clean literal regexes
    const tok = c.replace(new RegExp(`(?<![a-zA-Z])${v}(?![a-zA-Z])`, 'g'), 'X');
    const twoM = tok.match(/^(.+?)\s*(<=|<)\s*X\s*(<=|<)\s*(.+)$/);
    if (twoM) {
      const lo = evalExprT11(twoM[1].trim(), {}), hi = evalExprT11(twoM[4].trim(), {});
      const incL = twoM[2] === '<=', incR = twoM[3] === '<=';
      return (x) => (incL ? x >= lo - 1e-12 : x > lo + 1e-12) && (incR ? x <= hi + 1e-12 : x < hi - 1e-12);
    }
    const opM = tok.match(/X\s*(<=|>=|!=|=|<|>)\s*(.+)$/);
    if (opM) {
      const bound = evalExprT11(opM[2].trim(), {});
      switch (opM[1]) {
        case '<': return (x) => x < bound - 1e-12;
        case '<=': return (x) => x <= bound + 1e-12;
        case '>': return (x) => x > bound + 1e-12;
        case '>=': return (x) => x >= bound - 1e-12;
        case '=': return (x) => Math.abs(x - bound) < 1e-12;
        case '!=': return (x) => Math.abs(x - bound) >= 1e-12;
      }
    }
    return () => true;
  }

  function evalFnDefAt(def, xVal) {
    if (!def) return NaN;
    if (def.type === 'expr') return evalAST(def.ast, { [def.varName]: xVal });
    if (def.type === 'piecewise') {
      for (const b of def.branches) {
        if (b.test(xVal)) return evalAST(b.ast, { [def.varName]: xVal });
      }
      return NaN;
    }
    return NaN;
  }

  /**
   * Computes numerical limit (left, right, two-sided, or ±infinity) with asymptote & oscillation detection.
   */
  function computeLimitNumeric(fn, dir, a) {
    if (dir === '+inf' || dir === '-inf') {
      const sgn = dir === '+inf' ? 1 : -1;
      const xs = [10, 25, 50, 1e2, 3e2, 1e3, 3e3, 1e4, 3e4, 1e5].map((u) => sgn * u);
      const ys = xs.map((x) => fn(x));
      // Handle rapid exponential overflow to ±Infinity (e.g. e^x / x at x >= 1000 overflows IEEE-754 float64 to +Infinity!)
      const infPosCount = ys.filter((y) => y === Infinity).length;
      const infNegCount = ys.filter((y) => y === -Infinity).length;
      const finiteYs = ys.filter(Number.isFinite);
      if (infPosCount >= 2 && finiteYs.length >= 2 && finiteYs[finiteYs.length - 1] > 100 && finiteYs[finiteYs.length - 1] > finiteYs[finiteYs.length - 2] * 1.5) {
        return { kind: '+inf', value: Infinity };
      }
      if (infNegCount >= 2 && finiteYs.length >= 2 && finiteYs[finiteYs.length - 1] < -100 && finiteYs[finiteYs.length - 1] < finiteYs[finiteYs.length - 2] * 1.5) {
        return { kind: '-inf', value: -Infinity };
      }
      if (finiteYs.length < 4) return { kind: 'dne' };
      const last = finiteYs[finiteYs.length - 1];
      const prev = finiteYs[finiteYs.length - 2];
      const prev2 = finiteYs[finiteYs.length - 3];

      // Richardson extrapolation eliminates O(1/x) bias (e.g. sqrt(16x^6-x^2)/(6x^3+x^2) at -1e5 -> exact -2/3!)
      const refineInfLimit = (fallbackVal) => {
        const y1 = fn(sgn * 1e4), y2 = fn(sgn * 1e5);
        if (Number.isFinite(y1) && Number.isFinite(y2)) {
          const rich = (10 * y2 - y1) / 9;
          if (Number.isFinite(rich) && Math.abs(rich - y2) <= Math.max(1e-2, Math.abs(y2 - y1) * 2)) return rich;
        }
        return fallbackVal;
      };

      // Check oscillation (e.g. sin(x) vs sin(x)/x)
      const oscSamples = [];
      for (let i = 0; i < 16; i++) {
        const y = fn(sgn * (1e5 + i * 0.41));
        if (Number.isFinite(y)) oscSamples.push(y);
      }
      if (oscSamples.length >= 10) {
        const mn = Math.min(...oscSamples), mx = Math.max(...oscSamples);
        if (mx - mn < 1e-3) return { kind: 'finite', value: refineInfLimit((mn + mx) / 2) };
        if (Math.abs(last) < 100 && mx - mn > 0.05 && Math.abs(last - prev) > 0.02) {
          // Could be growing or oscillating — check growth magnitude
          if (Math.abs(last) < Math.abs(prev2) * 1.5) return { kind: 'dne' };
        }
      }

      // Check convergence to finite value
      if (Math.abs(last - prev) <= 1e-3 * Math.max(1, Math.abs(last)) &&
          Math.abs(prev - prev2) <= 1e-2 * Math.max(1, Math.abs(last))) {
        return { kind: 'finite', value: refineInfLimit(last) };
      }
      // Check divergence to +inf or -inf
      if (Math.abs(last) > 50 && Math.abs(last) > Math.abs(prev) * 1.4 && Math.sign(last) === Math.sign(prev)) {
        return { kind: last > 0 ? '+inf' : '-inf', value: last > 0 ? Infinity : -Infinity };
      }
      return { kind: 'dne' };
    }

    // One-sided helper
    function oneSide(sign) {
      const hs = [1e-2, 3e-3, 1e-3, 3e-4, 1e-4, 3e-5, 1e-5, 1e-6];
      const ys = hs.map((h) => fn(a + sign * h));
      const valid = ys.filter(Number.isFinite);
      if (valid.length < 3) return { kind: 'dne' };
      const yA = valid[valid.length - 3];
      const yB = valid[valid.length - 2];
      const yC = valid[valid.length - 1];
      // Blow-up to ±infinity
      if (Math.abs(yC) > 500 && Math.abs(yC) > Math.abs(yB) * 1.5 && Math.sign(yC) === Math.sign(yB)) {
        return { kind: yC > 0 ? '+inf' : '-inf', value: yC > 0 ? Infinity : -Infinity };
      }
      // Converged cleanly (avoid catastrophic cancellation at 1e-6 by checking 1e-4 & 3e-5!)
      const midIdx = Math.min(valid.length - 2, 5);
      const v1 = valid[midIdx - 1], v2 = valid[midIdx];
      if (Math.abs(v2 - v1) <= 1e-3 * Math.max(1, Math.abs(v2))) {
        return { kind: 'finite', value: v2 };
      }
      if (Math.abs(yC - yB) <= 1e-2 * Math.max(1, Math.abs(yC))) {
        return { kind: 'finite', value: yC };
      }
      return { kind: 'dne' };
    }

    if (dir === 'left') return oneSide(-1);
    if (dir === 'right') return oneSide(1);
    const L = oneSide(-1);
    const R = oneSide(1);
    if (L.kind === 'finite' && R.kind === 'finite' && Math.abs(L.value - R.value) < 1e-2 * Math.max(1, Math.abs(L.value))) {
      return { kind: 'finite', value: (L.value + R.value) / 2 };
    }
    if (L.kind === '+inf' && R.kind === '+inf') return { kind: '+inf', value: Infinity };
    if (L.kind === '-inf' && R.kind === '-inf') return { kind: '-inf', value: -Infinity };
    return { kind: 'dne', left: L, right: R };
  }

  function matchLimitRadio(res, choices, opts = {}) {
    if (!choices || choices.length < 2) return -1;
    if (res.kind === 'finite') {
      const idx = matchNumericChoice(choices, res.value, 1e-2);
      if (idx !== -1) return idx;
      // For graphical limit estimation (e.g. -3.785 vs choice -3.8), allow approximate match when unambiguously closest
      if (opts.fromGraph) {
        const cands = [];
        for (let i = 0; i < choices.length; i++) {
          const v = parseNumberLatex(choices[i].content || choices[i].text || '');
          if (Number.isFinite(v)) cands.push({ i, dist: Math.abs(v - res.value) });
        }
        cands.sort((a, b) => a.dist - b.dist);
        if (cands.length >= 1 && cands[0].dist <= 0.14 &&
            (cands.length === 1 || (cands[1].dist >= 0.25 && cands[1].dist >= cands[0].dist * 2.2))) {
          return cands[0].i;
        }
      }
    }
    if (res.kind === '+inf') {
      const idx = choices.findIndex((c) => /^\$?\s*\+?\\infty\s*\$?$|dương vô cực|\+∞|giới hạn vô cực/i.test(c.content || c.text || ''));
      if (idx !== -1) return idx;
    }
    if (res.kind === '-inf') {
      const idx = choices.findIndex((c) => /^\$?\s*-\\infty\s*\$?$|âm vô cực|-∞|giới hạn vô cực/i.test(c.content || c.text || ''));
      if (idx !== -1) return idx;
    }
    if (res.kind === 'dne') {
      const dneIdx = choices.findIndex((c) => /không tồn tại|does not exist/i.test(c.content || c.text || ''));
      if (dneIdx !== -1) return dneIdx;
      const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án|none of the above/i.test(c.content || c.text || ''));
      if (noneIdx !== -1) return noneIdx;
    }
    if (res.kind === '+inf' || res.kind === '-inf') {
      const idx = choices.findIndex((c) => /không tồn tại|vô cực|does not exist|unbounded/i.test(c.content || c.text || ''));
      if (idx !== -1) return idx;
      const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án|none of the above/i.test(c.content || c.text || ''));
      if (noneIdx !== -1) return noneIdx;
    }
    return -1;
  }

  function getGraphieEngineRef() {
    if (root && root.KAVGraphieEngine) return root.KAVGraphieEngine;
    if (typeof require === 'function') {
      try { return require('./graphie_engine.js'); } catch (_) {}
    }
    return null;
  }

  function queryAnyGraphAtX(g, a) {
    if (!g) return { leftLim: null, rightLim: null, fVal: null, va: null, matchingOpens: [] };
    if (g.isVectorGraph) {
      const ge = getGraphieEngineRef();
      if (ge && typeof ge.queryVectorGraphAtX === 'function') {
        return ge.queryVectorGraphAtX(g, a);
      }
    }
    return queryGraphAtX(g, a);
  }

  function getGraphLimitAtInf(g, side) {
    if (!g) return null;
    if (side === '+inf') {
      if (g.limPosInf !== null && g.limPosInf !== undefined) return g.limPosInf;
      const ha = (g.hAsymptotes || []).find((h) => h.side === 'both' || h.side === 'right');
      return ha ? ha.y : null;
    }
    if (g.limNegInf !== null && g.limNegInf !== undefined) return g.limNegInf;
    const ha = (g.hAsymptotes || []).find((h) => h.side === 'both' || h.side === 'left');
    return ha ? ha.y : null;
  }

  /**
   * Parses horizontal or vertical numerical limit tables (`x | -8.1 | -8.01 ...` or `x | f(x)` rows).
   */
  function parseNumericalLimitTable(norm) {
    const pairs = [];
    // 1. Horizontal table: `$x$ | $-8.1$ | $-8.01$ ...` followed by `$g(x)$ | $-0.14$ | ...`
    const lines = norm.split(/\r?\n/);
    const tblRows = lines
      .filter((l) => l.includes('|') && !/^[\s|:-]+$/.test(l))
      .map((l) => l.split('|').map((c) => c.trim()).filter((c) => c !== ''));

    for (let r = 0; r < tblRows.length - 1; r++) {
      const row0 = tblRows[r];
      const row1 = tblRows[r + 1];
      if (row0.length >= 4 && /^\$?\s*[xt]\s*\$?$/i.test(row0[0]) && row1.length >= 4) {
        const xs = row0.slice(1).map((c) => evalExprT11(c.replace(/\$/g, ''), {}));
        const ys = row1.slice(1).map((c) => evalExprT11(c.replace(/\$/g, ''), {}));
        if (xs.filter(Number.isFinite).length >= 3 && ys.filter(Number.isFinite).length >= 3) {
          for (let k = 0; k < Math.min(xs.length, ys.length); k++) {
            if (Number.isFinite(xs[k]) && Number.isFinite(ys[k])) pairs.push({ x: xs[k], y: ys[k] });
          }
          if (pairs.length >= 3) return pairs;
        }
      }
    }

    // 1b. Flattened horizontal table on one line (e.g. from exported/collapsed Markdown!)
    const flatHorizM = norm.match(/\$?\s*x\s*\$?\s*\|\s*([\s\S]+?)\s*(?::?-+:?\s*\|[\s|:-]+)\s*\$?\s*[fghkp]\s*\(\s*x\s*\)\s*\$?\s*\|\s*([\s\S]+?)(?:\*\*|\[\[☃|\n|$)/i);
    if (flatHorizM) {
      const xs = flatHorizM[1].split('|').map((c) => evalExprT11(c.replace(/\$/g, ''), {})).filter(Number.isFinite);
      const ys = flatHorizM[2].split('|').map((c) => evalExprT11(c.replace(/\$/g, ''), {})).filter(Number.isFinite);
      for (let k = 0; k < Math.min(xs.length, ys.length); k++) {
        pairs.push({ x: xs[k], y: ys[k] });
      }
      if (pairs.length >= 3) return pairs;
    }

    // 2. Vertical table (`$x_i$ | $y_i$` — works both multi-line AND flattened single-line!)
    const rowPairRe = /\$\s*([+-]?\d+(?:\.\d+)?)\s*\$\s*\|\s*\$\s*([+-]?\d+(?:\.\d+)?)\s*\$/g;
    for (const m of norm.matchAll(rowPairRe)) {
      const xv = Number(m[1]), yv = Number(m[2]);
      if (Number.isFinite(xv) && Number.isFinite(yv)) pairs.push({ x: xv, y: yv });
    }
    if (pairs.length >= 3) return pairs;

    return null;
  }

  function snapCleanLimitVal(v) {
    if (!Number.isFinite(v)) return v;
    const nearInt = Math.round(v);
    if (Math.abs(v - nearInt) <= 0.08) return nearInt;
    const nearHalf = Math.round(v * 2) / 2;
    if (Math.abs(v - nearHalf) <= 0.05) return nearHalf;
    const nearTenth = Math.round(v * 10) / 10;
    if (Math.abs(v - nearTenth) <= 0.025) return nearTenth;
    return Number(v.toFixed(3));
  }

  function solveCh5LimitsAndContinuity(rawContent, choices, multipleSelect, slug, widgetType, info) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();

    if (/tối đa bao nhiêu tiệm cận ngang/.test(lc)) return buildAnswerPlan(2, {
      widgetType, choices, steps: ['Mỗi phía $x\\to+\\infty$ và $x\\to-\\infty$ có nhiều nhất một giới hạn hữu hạn: tối đa hai tiệm cận ngang.']
    });
    if (/phương trình.*tiệm cận ngang/.test(lc) && !/đồ thị như hình/i.test(lc) && !/\\lim/.test(norm) && choices.length >= 2) {
      const fnsHa = extractNamedFunctionsT11(norm);
      let def = Object.values(fnsHa)[0] || null;
      if (!def) {
        const yEqM = norm.match(/\by\s*=\s*([^$\n.]+?)(?:\$|\n|\.|$)/);
        if (yEqM && yEqM[1].trim()) {
          const yExpr = yEqM[1].trim();
          const yAst = parseLatexToAST(yExpr);
          if (yAst) def = { type: 'expr', varName: 'x', expr: yExpr, ast: yAst };
        }
      }
      if (def) {
        const evalHa = (x) => evalFnDefAt(def, x);
        const lPos = computeLimitNumeric(evalHa, '+inf', Infinity);
        const lNeg = computeLimitNumeric(evalHa, '-inf', -Infinity);
        const haVals = [];
        const addVal = (v) => {
          if (Number.isFinite(v) && !haVals.some((u) => Math.abs(u - v) < 1e-3)) haVals.push(v);
        };
        if (lPos.kind === 'finite') addVal(lPos.value);
        if (lNeg.kind === 'finite') addVal(lNeg.value);
        const parseChoiceYVals = (rawCh) => {
          const cn = normT11Latex(rawCh || '').replace(/\\\\/g, ' ').replace(/\$/g, ' ').trim();
          const vals = [];
          for (const m of cn.matchAll(/y\s*=\s*([^,;và\n]+?)(?=(?:\s*(?:,|;|và|and)\s*y\s*=)|\s*$)/gi)) {
            const v = evalExprT11(m[1].trim(), {});
            if (Number.isFinite(v) && !vals.some((u) => Math.abs(u - v) < 1e-3)) vals.push(v);
          }
          return vals;
        };
        if (haVals.length === 0) {
          const noneIdx = choices.findIndex((c) => /không có|không tồn tại/i.test(c.content || c.text || ''));
          if (noneIdx !== -1) {
            return { ok: true, action: 'radio', choiceIndex: noneIdx, steps: [`Hàm số $${def.expr}$ không có giới hạn hữu hạn khi $x\\to\\pm\\infty$ → không có tiệm cận ngang.`] };
          }
        } else {
          // Prefer exact combined match (e.g. "$y=-\frac{\pi}{2}$ và $y=\frac{\pi}{2}$")
          const exactIdx = choices.findIndex((c) => {
            const ys = parseChoiceYVals(c.content || c.text || '');
            return ys.length === haVals.length && haVals.every((h) => ys.some((y) => Math.abs(y - h) < 1e-3));
          });
          if (exactIdx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: exactIdx,
              steps: [`Tính giới hạn vô cực của $${def.expr}$: $\\lim_{x\\to -\\infty}=${lNeg.kind === 'finite' ? roundHalfUpNumber(lNeg.value, 4) : lNeg.kind}$, $\\lim_{x\\to +\\infty}=${lPos.kind === 'finite' ? roundHalfUpNumber(lPos.value, 4) : lPos.kind}$ → ${choices[exactIdx].content}.`]
            };
          }
          if (multipleSelect) {
            const matched = [];
            choices.forEach((c, idx) => {
              const ys = parseChoiceYVals(c.content || c.text || '');
              if (ys.length === 1 && haVals.some((h) => Math.abs(h - ys[0]) < 1e-3)) matched.push(idx);
            });
            if (matched.length > 0) {
              return { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps: [`Các tiệm cận ngang khớp với giới hạn tại vô cực.`] };
            }
          }
        }
      }
    }
    if (/phương trình.*tiệm cận đứng/.test(lc) && !/đồ thị như hình/i.test(lc) && !/\\lim/.test(norm) && choices.length >= 2) {
      const fnsVa = extractNamedFunctionsT11(norm);
      let def = Object.values(fnsVa)[0] || null;
      if (!def) {
        const yEqM = norm.match(/\by\s*=\s*([^$\n.]+?)(?:\$|\n|\.|$)/);
        if (yEqM && yEqM[1].trim()) {
          const yExpr = yEqM[1].trim();
          const yAst = parseLatexToAST(yExpr);
          if (yAst) def = { type: 'expr', varName: 'x', expr: yExpr, ast: yAst };
        }
      }
      if (def) {
        // Optional interval restriction: "Trên đoạn $[0, \pi]$" or "trên khoảng $(-2; 5)$"
        let domLo = -Infinity, domHi = Infinity, closedL = true, closedR = true;
        const domM = norm.match(/(?:trên\s*(?:đoạn|khoảng|nửa khoảng)\s*)?\$?\s*([\[\(])\s*([^$,;\n]+?)\s*[,;]\s*([^$\]\)\n]+?)\s*([\]\)])\s*\$?/i);
        if (domM) {
          const loV = evalExprT11(domM[2], {});
          const hiV = evalExprT11(domM[3], {});
          if (Number.isFinite(loV) && Number.isFinite(hiV) && loV < hiV) {
            domLo = loV; domHi = hiV;
            closedL = domM[1] === '[';
            closedR = domM[4] === ']';
          }
        }
        const inDomain = (c) => (closedL ? c >= domLo - 1e-6 : c > domLo + 1e-6) && (closedR ? c <= domHi + 1e-6 : c < domHi - 1e-6);
        const evalVa = (x) => evalFnDefAt(def, x);
        const isVerticalAsymptote = (c) => {
          if (!Number.isFinite(c) || !inDomain(c)) return false;
          const L = computeLimitNumeric(evalVa, 'left', c);
          const R = computeLimitNumeric(evalVa, 'right', c);
          if (L.kind === '+inf' || L.kind === '-inf' || R.kind === '+inf' || R.kind === '-inf') return true;
          // Secondary blow-up check when one side is outside domain (e.g. ln(x) at x = 0+)
          const checkBlow = (sgn) => {
            const v1 = Math.abs(evalVa(c + sgn * 1e-4));
            const v2 = Math.abs(evalVa(c + sgn * 1e-5));
            const v3 = Math.abs(evalVa(c + sgn * 1e-6));
            return Number.isFinite(v1) && Number.isFinite(v2) && Number.isFinite(v3) && v3 > 500 && v3 > v2 * 2 && v2 > v1 * 2;
          };
          return checkBlow(-1) || checkBlow(1);
        };
        const parseChoiceXVals = (rawCh) => {
          const cn = normT11Latex(rawCh || '').replace(/\\\\/g, ' ').replace(/\$/g, ' ').trim();
          const vals = [];
          for (const m of cn.matchAll(/x\s*=\s*([^,;và\n]+?)(?=(?:\s*(?:,|;|và|and)\s*x\s*=)|\s*$)/gi)) {
            const v = evalExprT11(m[1].trim().replace(/\.$/, ''), {});
            if (Number.isFinite(v) && !vals.some((u) => Math.abs(u - v) < 1e-6)) vals.push(v);
          }
          return vals;
        };
        // Collect all unique candidate x values across choices and test each
        const allCandXs = [];
        for (const ch of choices) {
          for (const xv of parseChoiceXVals(ch.content || ch.text || '')) {
            if (!allCandXs.some((u) => Math.abs(u - xv) < 1e-6)) allCandXs.push(xv);
          }
        }
        const truePoles = allCandXs.filter(isVerticalAsymptote);
        const indices = [];
        if (truePoles.length === 0) {
          const noneIdx = choices.findIndex((c) => /không có|không tồn tại/i.test(c.content || c.text || ''));
          if (noneIdx !== -1) indices.push(noneIdx);
        } else {
          // Prefer exact combined set match in single-select mode
          const exactIdx = choices.findIndex((c) => {
            const xs = parseChoiceXVals(c.content || c.text || '');
            return xs.length === truePoles.length && truePoles.every((p) => xs.some((x) => Math.abs(x - p) < 1e-5));
          });
          if (exactIdx !== -1 && !multipleSelect) {
            indices.push(exactIdx);
          } else {
            for (let i = 0; i < choices.length; i++) {
              const xs = parseChoiceXVals(choices[i].content || choices[i].text || '');
              if (xs.length >= 1 && xs.every((x) => truePoles.some((p) => Math.abs(p - x) < 1e-5))) {
                indices.push(i);
              }
            }
          }
        }
        if (indices.length > 0) {
          const steps = [
            `Kiểm tra giới hạn trái/phải của hàm số $${def.expr}$ tại các điểm nghi ngờ tiệm cận đứng:`,
            truePoles.length
              ? `Các đường tiệm cận đứng thực sự: ${truePoles.map((p) => `$x = ${roundHalfUpNumber(p, 4)}$`).join(', ')} → chọn ${indices.map((i) => choices[i].content).join(', ')}.`
              : 'Mọi nghiệm mẫu đều khử được (điểm khuyết) hoặc giới hạn hữu hạn → Không có tiệm cận đứng.'
          ];
          return multipleSelect
            ? { ok: true, action: 'multi_radio', choiceIndices: indices, choiceIndex: indices[0], steps }
            : { ok: true, action: 'radio', choiceIndex: indices[0], steps };
        }
      }
    }

    // 5.1 Infinite Geometric Series (`geometric-series-of-constants` — BOTH `\sum` AND expanded `a_1 + a_2 + a_3 + ...`!)
    if (slug === 'geometric-series-of-constants' || (/\\sum/.test(norm) && /\\infty|\+∞/.test(norm)) ||
        /cấp số nhân lùi vô hạn|tổng của cấp số nhân sau/i.test(lc)) {
      let u1 = NaN, u2 = NaN;
      const sigM = norm.match(/\\sum(?:\s*\\limits)?\s*_\{+\s*([a-zA-Z])\s*=\s*([+-]?\d+)\s*\}+\s*\^\{+\s*\+?\\infty\s*\}+\s*([\s\S]+?)(?:=|\$|$)/);
      if (sigM) {
        const idxVar = sigM[1], lo = parseInt(sigM[2], 10);
        let body = sigM[3].replace(/\$/g, '').trim();
        while (body.startsWith('{') && body.endsWith('}')) { body = body.slice(1, -1).trim(); }
        const ast = parseLatexToAST(body);
        u1 = evalAST(ast, { [idxVar]: lo });
        u2 = evalAST(ast, { [idxVar]: lo + 1 });
      } else if (/cấp số nhân lùi vô hạn|tổng của cấp số nhân sau/i.test(lc)) {
        const terms = extractSequenceTerms(rawContent);
        if (terms && terms.length >= 3) {
          const t1 = terms[0].toNumber(), t2 = terms[1].toNumber(), t3 = terms[2].toNumber();
          if (Math.abs(t1) > 1e-12 && Math.abs(t2) > 1e-12 && Math.abs(t3 / t2 - t2 / t1) < 1e-3) {
            u1 = t1;
            u2 = t2;
          }
        }
      }
      if (Number.isFinite(u1) && Number.isFinite(u2) && Math.abs(u1) > 1e-12) {
        const q = u2 / u1;
        if (Math.abs(q) >= 1 - 1e-9) {
          const idx = choices.findIndex((c) => /không lùi vô hạn|không hội tụ|phân kỳ|diverges/i.test(c.content || c.text || ''));
          if (idx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: idx,
              steps: [`Công bội $q = ${roundHalfUpNumber(q, 4)}$ có $|q| \\ge 1$ → Cấp số nhân không lùi vô hạn.`]
            };
          }
        } else {
          const sInf = u1 / (1 - q);
          return buildAnswerPlan(sInf, {
            widgetType, choices,
            steps: [
              `Số hạng đầu $u_1 = ${roundHalfUpNumber(u1, 4)}$, công bội $q = ${roundHalfUpNumber(q, 4)}$ thỏa $|q| < 1$.`,
              `Tổng cấp số nhân lùi vô hạn: $S = \\frac{u_1}{1 - q} = \\frac{${roundHalfUpNumber(u1, 4)}}{1 - (${roundHalfUpNumber(q, 4)})} = ${roundHalfUpNumber(sInf, 4)}$.`
            ]
          });
        }
      }
    }

    // 5.1b One-sided unbounded limits pair (`limits-at-infinity-where-f-x--is-unbounded`)
    if (slug === 'limits-at-infinity-where-f-x--is-unbounded' ||
        (/giới hạn một phía|one-sided limits/i.test(lc) && choices.length >= 2 && choices.every((c) => /\\lim/.test(c.content || '')))) {
      const fns = extractNamedFunctionsT11(norm);
      const def = Object.values(fns)[0];
      const ptM = norm.match(/tại\s*\$?[a-z]\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/i);
      if (def && ptM) {
        const a = evalExprT11(ptM[1], {});
        if (Number.isFinite(a)) {
          const L = computeLimitNumeric((x) => evalFnDefAt(def, x), 'left', a);
          const R = computeLimitNumeric((x) => evalFnDefAt(def, x), 'right', a);
          const signOf = (r) => r.kind === '+inf' ? '+' : (r.kind === '-inf' ? '-' : '');
          const sL = signOf(L), sR = signOf(R);
          if (sL && sR) {
            for (let i = 0; i < choices.length; i++) {
              const cn = normT11Latex(choices[i].content || '');
              const parts = cn.split(/\s+(?:và|and)\s+/i);
              if (parts.length >= 2) {
                let matchL = false, matchR = false;
                for (const p of parts) {
                  const ls = parseLimitTarget(p);
                  const infM = p.match(/=\s*([+-])?\s*\\infty/);
                  if (!ls || !infM) continue;
                  const sgn = infM[1] === '-' ? '-' : '+';
                  if (ls.dir === 'right' && sgn === sR) matchR = true;
                  if (ls.dir === 'left' && sgn === sL) matchL = true;
                }
                if (matchL && matchR) {
                  return {
                    ok: true, action: 'radio', choiceIndex: i,
                    steps: [
                      `Xét dấu tử số và mẫu số của $${def.expr}$ khi $x \\to ${a}^+$ và $x \\to ${a}^-$:`,
                      `$\\lim_{x\\to ${a}^+} = ${sR}\\infty$ và $\\lim_{x\\to ${a}^-} = ${sL}\\infty$ → chọn đáp án ${String.fromCharCode(65 + i)}.`
                    ]
                  };
                }
              }
            }
          }
        }
      }
    }

    // 5.2 Flowchart Orderer (`selecting-procedures-for-calculating-limits-3`)
    if (slug === 'selecting-procedures-for-calculating-limits-3' || widgetType === 'orderer') {
      const limSpec = parseLimitTarget(norm);
      const fns = extractNamedFunctionsT11(norm);
      if (limSpec) {
        const fnDef = Object.values(fns)[0];
        const exprStr = fnDef ? fnDef.expr : limSpec.expr;
        const ast = fnDef ? fnDef.ast : parseLatexToAST(exprStr);
        const a = limSpec.a;
        const v = (fnDef && fnDef.varName) || limSpec.variable || 'x';
        const cards = info.ordererOptions || [
          'A. Thay trực tiếp',
          'B. Đồ thị hàm số có đường tiệm cận',
          'C. Tìm được giới hạn',
          'D. Trường hợp vô định',
          'E. Phân tích thành nhân tử',
          'F. Sử dụng biểu thức liên hợp',
          'G. Áp dụng công thức biến đổi lượng giác'
        ];
        const findCard = (letter) => cards.find((c) => new RegExp(`^\\s*${letter}\\b`, 'i').test(c)) || letter;

        // Evaluate numerator & denominator at x = a
        let numVal = NaN, denVal = NaN;
        if (ast && ast.op === '/') {
          numVal = evalAST(ast.l, { [v]: a });
          denVal = evalAST(ast.r, { [v]: a });
        }
        const directVal = evalAST(ast, { [v]: a });
        const pathLetters = ['A'];
        if (Number.isFinite(directVal) && !(Math.abs(denVal) < 1e-9)) {
          pathLetters.push('C');
        } else if (Number.isFinite(numVal) && Math.abs(numVal) > 1e-6 && Math.abs(denVal) < 1e-9) {
          pathLetters.push('B');
        } else {
          // Indeterminate 0/0 -> D
          pathLetters.push('D');
          if (/e\s*\^|\\(?:exp|log|ln)/.test(exprStr)) {
            const other = cards.find((c) => /ước lượng|xấp xỉ|approximation|phương pháp khác|cách khác|other method|quy tắc l'h/i.test(c)) ||
              cards.find((c) => /^\s*H(?:\.|\s)/i.test(c));
            const letter = other?.match(/^\s*([A-Z])(?:\.|\s)/i)?.[1];
            if (!letter) return null; // Factoring is not a justified default for x*e^x-e.
            pathLetters.push(letter.toUpperCase());
            return { ok: true, action: 'orderer', cardLetters: pathLetters,
              cardTexts: pathLetters.map(findCard), steps: ['Thay trực tiếp cho dạng 0/0. Các phép khử bằng nhân tử, liên hợp và công thức lượng giác không áp dụng trực tiếp; dùng thẻ ước lượng/phương pháp khác trong sơ đồ.'] };
          }
          if (/\\(?:sin|cos|tan|cot)/.test(exprStr)) pathLetters.push('G');
          else if (/\\sqrt/.test(exprStr)) pathLetters.push('F');
          else pathLetters.push('E');
          // Re-substitute after algebra -> A -> B or C
          pathLetters.push('A');
          const trueLim = computeLimitNumeric((x) => evalAST(ast, { [v]: x }), limSpec.dir, a);
          pathLetters.push(trueLim.kind === 'finite' ? 'C' : 'B');
        }
        const cardTexts = pathLetters.map(findCard);
        return {
          ok: true,
          action: 'orderer',
          cardLetters: pathLetters,
          cardTexts,
          steps: [
            `Phân tích $\\lim_{${v}\\to ${limSpec.targetRaw}} (${exprStr})$ theo sơ đồ thuật toán:`,
            `Trình tự các bước: ${cardTexts.join(' → ')}.`
          ]
        };
      }
    }

    // 5.3 Direct Substitution Outcome (`conditions-for-using-direct-substitution`)
    if (slug === 'conditions-for-using-direct-substitution' ||
        /điều gì sẽ xảy ra khi ta sử dụng phương pháp thay trực tiếp/i.test(lc)) {
      const limSpec = parseLimitTarget(norm);
      const fns = extractNamedFunctionsT11(norm);
      const fnDef = Object.values(fns)[0];
      if (limSpec && (fnDef || limSpec.expr)) {
        const ast = fnDef ? fnDef.ast : parseLatexToAST(limSpec.expr);
        const v = (fnDef && fnDef.varName) || limSpec.variable || 'x';
        const a = limSpec.a;
        let outcome = 'valid';
        if (ast.op === '/') {
          const nv = evalAST(ast.l, { [v]: a });
          const dv = evalAST(ast.r, { [v]: a });
          if (Math.abs(dv) < 1e-9) {
            outcome = (Math.abs(nv) < 1e-7 || !Number.isFinite(nv)) ? 'indeterminate' : 'asymptote';
          }
        } else {
          const val = evalAST(ast, { [v]: a });
          if (!Number.isFinite(val)) outcome = 'asymptote';
        }
        let idx = -1;
        if (outcome === 'valid') idx = choices.findIndex((c) => /tìm được giới hạn|tồn tại và/i.test(c.content || ''));
        else if (outcome === 'asymptote') idx = choices.findIndex((c) => /tiệm cận|không tồn tại/i.test(c.content || ''));
        else idx = choices.findIndex((c) => /vô định|chưa kết luận|inconclusive/i.test(c.content || ''));
        if (idx !== -1) {
          return {
            ok: true, action: 'radio', choiceIndex: idx,
            steps: [`Thay trực tiếp $${v} = ${limSpec.targetRaw}$ vào hàm số → ${choices[idx].content}.`]
          };
        }
      }
    }

    // 5.4 Next Step for Indeterminate 0/0 (`selecting-procedures-for-calculating-limits-2`)
    if (slug === 'selecting-procedures-for-calculating-limits-2' ||
        /bước tiếp theo.*nên sử dụng phương pháp nào/i.test(lc)) {
      const hasTrig = /\\(?:sin|cos|tan|cot|sec|csc)/.test(norm);
      const hasRadical = /\\sqrt/.test(norm);
      let idx = -1;
      if (hasTrig) idx = choices.findIndex((c) => /lượng giác|trig/i.test(c.content || ''));
      else if (hasRadical) idx = choices.findIndex((c) => /liên hợp|conjugate/i.test(c.content || ''));
      else idx = choices.findIndex((c) => /phân tích thành nhân tử|factor/i.test(c.content || ''));
      if (idx !== -1) {
        return {
          ok: true, action: 'radio', choiceIndex: idx,
          steps: [`Dạng vô định $\\frac{0}{0}$ có chứa ${hasTrig ? 'hàm lượng giác' : hasRadical ? 'căn thức' : 'đa thức'} → chọn phương pháp: ${choices[idx].content}.`]
        };
      }
    }

    // 5.5 Algebraic Continuity at a Point (`continuity-at-a-point-algebraic`) — Yes/No OR Solve unknown constant k/c/m!
    if (slug === 'continuity-at-a-point-algebraic' ||
        (norm.includes('\\begin{cases}') && /liên tục tại/i.test(lc))) {
      const fns = extractNamedFunctionsT11(norm);
      const pw = Object.values(fns).find((f) => f.type === 'piecewise');
      const ptM = norm.match(/liên tục tại\s*\$?[a-zA-Z]\s*=\s*([^$?.,\s]+)/i);
      if (pw && ptM) {
        const a = evalExprT11(ptM[1], {});
        if (Number.isFinite(a)) {
          // Variant A: Find constant k/c/m/b so piecewise function is continuous at x = a!
          const paramM = norm.match(/(?:hằng số|giá trị(?:\s+của)?)\s*\$?([kcmab])\$?/i);
          if (paramM && (widgetType === 'numeric' || widgetType === 'expression' || /tìm.*(?:để|sao cho).*liên tục/i.test(lc))) {
            const pName = paramM[1];
            const knownBranch = pw.branches.find((b) => !new RegExp(`(?<![a-zA-Z])${pName}(?![a-zA-Z])`).test(b.expr));
            const paramBranch = pw.branches.find((b) => new RegExp(`(?<![a-zA-Z])${pName}(?![a-zA-Z])`).test(b.expr));
            if (knownBranch && paramBranch) {
              const targetLim = computeLimitNumeric((x) => evalAST(knownBranch.ast, { [pw.varName]: x }), 'both', a);
              const targetVal = targetLim.kind === 'finite' ? targetLim.value : evalAST(knownBranch.ast, { [pw.varName]: a });
              if (Number.isFinite(targetVal)) {
                const v0 = evalAST(paramBranch.ast, { [pw.varName]: a, [pName]: 0 });
                const v1 = evalAST(paramBranch.ast, { [pw.varName]: a, [pName]: 1 });
                if (Number.isFinite(v0) && Number.isFinite(v1) && Math.abs(v1 - v0) > 1e-9) {
                  const kSol = (targetVal - v0) / (v1 - v0);
                  return buildAnswerPlan(kSol, {
                    widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
                    steps: [
                      `Để hàm số liên tục tại $x = ${a}$, cần $\\lim_{x\\to ${a}} f(x) = f(${a}) = ${roundHalfUpNumber(targetVal, 4)}$.`,
                      `Giải phương trình tuyến tính theo $${pName}$ thu được $${pName} = ${formatExactNumberT11(kSol)?.plainNumeric || roundHalfUpNumber(kSol, 4)}$.`
                    ]
                  });
                }
              }
            }
          }

          // Variant B: Yes/No continuity check at x = a
          const L = computeLimitNumeric((x) => evalFnDefAt(pw, x), 'left', a);
          const R = computeLimitNumeric((x) => evalFnDefAt(pw, x), 'right', a);
          const fa = evalFnDefAt(pw, a);
          const isCont = L.kind === 'finite' && R.kind === 'finite' && Number.isFinite(fa) &&
            Math.abs(L.value - R.value) < 1e-3 && Math.abs(L.value - fa) < 1e-3;
          const idx = choices.findIndex((c) => isCont ? /^\s*có(?![a-zA-ZÀ-ỹ])|liên tục|yes/i.test(c.content || '') : /^\s*không(?![a-zA-ZÀ-ỹ])|gián đoạn|no/i.test(c.content || ''));
          if (idx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: idx,
              steps: [
                `Tính tại $x = ${a}$: $\\lim_{x\\to ${a}^-} = ${L.kind === 'finite' ? roundHalfUpNumber(L.value, 4) : L.kind}$, $\\lim_{x\\to ${a}^+} = ${R.kind === 'finite' ? roundHalfUpNumber(R.value, 4) : R.kind}$, giá trị hàm $= ${Number.isFinite(fa) ? roundHalfUpNumber(fa, 4) : 'KXD'}$.`,
                isCont ? 'Ba giá trị bằng nhau → Hàm số LIÊN TỤC (Chọn Có).' : 'Không bằng nhau / không xác định → Hàm số KHÔNG liên tục (Chọn Không).'
              ]
            };
          }
        }
      }
    }

    // 5.6 Continuity of Common Functions (`continuous-functions`)
    if (slug === 'continuous-functions' ||
        (/hàm số nào.*liên tục/i.test(lc) && !/đồ thị/.test(lc) && choices.some((c) => /chỉ hàm|cả hàm|không có hàm/i.test(c.content || '')))) {
      const fns = extractNamedFunctionsT11(norm);
      const ptM = norm.match(/liên tục tại\s*\$?[a-zA-Z]\s*=\s*([^$?.,\s]+)/i);
      const names = Object.keys(fns);
      if (names.length >= 2) {
        const isContFn = (def) => {
          if (ptM) {
            const a = evalExprT11(ptM[1], {});
            const v = evalFnDefAt(def, a);
            const vL = evalFnDefAt(def, a - 1e-5);
            const vR = evalFnDefAt(def, a + 1e-5);
            // Special exact checks for tan/cot/rational/ln/sqrt
            if (!Number.isFinite(v) || Math.abs(v) > 1e6) return false;
            if (!Number.isFinite(vL) || !Number.isFinite(vR)) return false;
            if (Math.abs(vL - v) > 1e-2 * Math.max(1, Math.abs(v)) || Math.abs(vR - v) > 1e-2 * Math.max(1, Math.abs(v))) return false;
            return true;
          }
          // Continuity over all real numbers R: check denominators/trig/ln/even-roots (odd roots like \sqrt[3]{x}, \sqrt[5]{x} ARE continuous on R!)
          const ex = def.expr;
          if (/\\(?:tan|cot|sec|csc|ln|log)/.test(ex)) return false;
          // Reject even roots (\sqrt{...} or \sqrt[2k]{...}), allow odd roots (\sqrt[3]{...}, \sqrt[5]{...})!
          if (/\\sqrt\s*\{/.test(ex)) return false;
          for (const rm of ex.matchAll(/\\sqrt\s*\[\s*(\d+)\s*\]/g)) {
            if (parseInt(rm[1], 10) % 2 === 0) return false;
          }
          if (def.ast.op === '/') {
            // Check if denominator can be 0 on [-20, 20]
            for (let x = -20; x <= 20; x += 0.25) {
              const d = evalAST(def.ast.r, { [def.varName]: x });
              if (!Number.isFinite(d) || Math.abs(d) < 1e-6) return false;
            }
          }
          // Numerical spot-check across negative, zero, positive reals
          for (const xp of [-8, -1, 0, 1, 8]) {
            const v = evalFnDefAt(def, xp);
            if (!Number.isFinite(v)) return false;
          }
          return true;
        };
        const n1 = names[0], n2 = names[1];
        const ok1 = isContFn(fns[n1]);
        const ok2 = isContFn(fns[n2]);
        let idx = -1;
        if (ok1 && ok2) idx = choices.findIndex((c) => /cả/i.test(c.content || ''));
        else if (!ok1 && !ok2) idx = choices.findIndex((c) => /không có/i.test(c.content || ''));
        else {
          const targetName = ok1 ? n1 : n2;
          idx = choices.findIndex((c) => new RegExp(`chỉ.*\\b${targetName}\\b`, 'i').test(String(c.content || '').replace(/\$/g, '')));
        }
        if (idx !== -1) {
          return {
            ok: true, action: 'radio', choiceIndex: idx,
            steps: [
              `Xét tập xác định và tính liên tục của $${n1}(x) = ${fns[n1].expr}$ (${ok1 ? 'Liên tục' : 'Không liên tục'}) và $${n2}(x) = ${fns[n2].expr}$ (${ok2 ? 'Liên tục' : 'Không liên tục'}).`,
              `Kết luận: ${choices[idx].content}.`
            ]
          };
        }
      }
    }

    // 5.6b Multi-Input Function Table + Horizontal Asymptote OR Trailing Radio Limit (`infinite-limits-challenge`, Notes #3, #4, #9!)
    if ((slug === 'infinite-limits-challenge' || /điền các giá trị còn thiếu vào bảng|để điền vào bảng|giá trị bị thiếu trong bảng/i.test(lc)) &&
        (widgetType === 'multi_widget' || (info.inputCount || 0) >= 1)) {
      const fnsTbl = extractNamedFunctionsT11(norm);
      const def = Object.values(fnsTbl)[0];
      if (def) {
        const tblXs = [];
        for (const m of norm.matchAll(/\$\s*([+-]?\d+(?:\.\d+)?)\s*\$\s*\|\s*(?:\[\[☃|\[___\])/g)) {
          tblXs.push(Number(m[1]));
        }
        if (tblXs.length >= 1) {
          const roundDec = detectRoundingDecimals(rawContent) ?? 5;
          const outInputs = [];
          const steps = [`Tính giá trị hàm số $${def.expr}$ tại các mốc $x$ (làm tròn ${roundDec} chữ số thập phân):`];
          for (const xv of tblXs) {
            const yv = evalFnDefAt(def, xv);
            if (!Number.isFinite(yv)) { outInputs.length = 0; break; }
            const sVal = Math.abs(yv) < 1e-12 ? '0' : roundHalfUpNumber(yv, roundDec);
            outInputs.push(sVal);
            steps.push(`$f(${xv}) \\approx ${sVal}$.`);
          }
          if (outInputs.length === tblXs.length) {
            // Check trailing horizontal asymptote input (`tiệm cận ngang ... y = [[☃`)
            if (/tiệm cận ngang/i.test(lc) && (outInputs.length < (info.inputCount || 0) || /y\s*=\s*\$?\s*(?:\[\[☃|\[___\])/i.test(norm))) {
              const limInf = computeLimitNumeric((x) => evalFnDefAt(def, x), '+inf', Infinity);
              const haVal = limInf.kind === 'finite' ? snapCleanLimitVal(limInf.value) : 0;
              const haStr = String(haVal);
              outInputs.push(haStr);
              steps.push(`Khi $x \\to +\\infty$, $f(x) \\to ${haStr}$ → phương trình tiệm cận ngang $y = ${haStr}$.`);
            }
            // Check trailing radio limit (`[[☃ radio 1]]`, e.g. `\lim_{x\to +\infty} f(x)` or `\lim_{x\to 0^+} \frac{\ln x}{x}`)
            let trailingChoiceIndex = -1;
            if (choices.length >= 2) {
              const limSpecTbl = parseLimitTarget(norm);
              if (limSpecTbl) {
                const limRes = computeLimitNumeric((x) => evalFnDefAt(def, x), limSpecTbl.dir, limSpecTbl.a);
                trailingChoiceIndex = matchLimitRadio(limRes, choices);
                if (trailingChoiceIndex !== -1) {
                  steps.push(`Giới hạn từ bảng giá trị → chọn ${choices[trailingChoiceIndex].content}.`);
                }
              }
            }
            const plan = {
              ok: true,
              action: 'multi_widget',
              inputs: outInputs,
              expressions: outInputs.map((v) => ({ latex: v, keystrokes: buildKeystrokes(v) })),
              steps
            };
            if (trailingChoiceIndex !== -1) plan.choiceIndex = trailingChoiceIndex;
            return plan;
          }
        }
      }
    }

    // 5.6c Numerical Limit Table Inference (`limits-intro`, `infinite-limits-challenge`, Notes #6, #7, #17, #18!)
    if ((slug === 'limits-intro' || slug === 'infinite-limits-challenge' || /bảng (?:dưới đây|sau)|liệt kê một số giá trị/i.test(lc)) &&
        choices.length >= 2 && !choices.some((c) => c.vectorGraph || /!\[[^\]]{10,}\]/.test(c.content || ''))) {
      const tblPairs = parseNumericalLimitTable(norm);
      if (tblPairs && tblPairs.length >= 3) {
        const sorted = [...tblPairs].sort((p, q) => p.x - q.x);
        const xs = sorted.map((p) => p.x);
        const minX = xs[0], maxX = xs[xs.length - 1];
        const allPosBig = minX > 0 && maxX >= 50 && maxX / Math.max(1e-6, minX) >= 10;
        const allNegBig = maxX < 0 && minX <= -50 && Math.abs(minX) / Math.max(1e-6, Math.abs(maxX)) >= 10;

        if (allPosBig || allNegBig) {
          // Case 1: Table approaches +∞ or -∞ (Note #7: x = 100..10^7 -> f(x) oscillates toward 2)
          const ordered = allPosBig ? sorted : [...sorted].reverse();
          const ys = ordered.map((p) => p.y);
          const yLast = ys[ys.length - 1], yPrev = ys[ys.length - 2], yPrev2 = ys[ys.length - 3];
          const dir = allPosBig ? '+inf' : '-inf';
          let limInfRes = { kind: 'dne' };
          if (Math.abs(yLast - yPrev) < 0.08 && Math.abs(yLast - yPrev) < Math.abs(yPrev - yPrev2) + 0.02) {
            limInfRes = { kind: 'finite', value: snapCleanLimitVal((yLast + yPrev) / 2) };
          } else if (Math.abs(yLast) >= 500 && Math.abs(yLast) > Math.abs(yPrev) * 1.8 && Math.sign(yLast) === Math.sign(yPrev)) {
            limInfRes = { kind: yLast > 0 ? '+inf' : '-inf', value: yLast > 0 ? Infinity : -Infinity };
          }

          if (limInfRes.kind !== 'dne') {
            // Check statement choices first (e.g. `\lim_{x\to +\infty} f(x) = 2` or `tiệm cận ngang y = 2`)
            const matchedStmts = [];
            for (let i = 0; i < choices.length; i++) {
              const cn = normT11Latex(choices[i].content || '');
              const ls = parseLimitTarget(cn);
              if (ls && ls.dir === dir) {
                const rhsM = cn.match(/=\s*([+-]?\d+(?:\.\d+)?|[+-]?\\infty)\s*\.?\s*\$?$/);
                if (rhsM) {
                  const rv = /\\infty/.test(rhsM[1]) ? (rhsM[1].startsWith('-') ? -Infinity : Infinity) : Number(rhsM[1]);
                  if ((rv === limInfRes.value) || (Number.isFinite(rv) && Number.isFinite(limInfRes.value) && Math.abs(rv - limInfRes.value) < 0.15)) {
                    matchedStmts.push(i);
                  }
                }
              } else if (limInfRes.kind === 'finite' && /tiệm cận ngang/i.test(cn)) {
                const ym = cn.match(/y\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
                if (ym && Math.abs(Number(ym[1]) - limInfRes.value) < 0.15) matchedStmts.push(i);
              }
            }
            if (matchedStmts.length > 0) {
              return multipleSelect
                ? { ok: true, action: 'multi_radio', choiceIndices: matchedStmts, choiceIndex: matchedStmts[0], steps: [`Từ bảng giá trị, khi $x \\to ${dir === '+inf' ? '+\\infty' : '-\\infty'}$ thì $f(x) \\to ${limInfRes.value}$.`] }
                : { ok: true, action: 'radio', choiceIndex: matchedStmts[0], steps: [`Từ bảng giá trị, khi $x \\to ${dir === '+inf' ? '+\\infty' : '-\\infty'}$ thì $f(x) \\to ${limInfRes.value}$.`] };
            }
            const directIdx = matchLimitRadio(limInfRes, choices);
            if (directIdx !== -1) {
              return { ok: true, action: 'radio', choiceIndex: directIdx, steps: [`Từ bảng giá trị, khi $x \\to ${dir === '+inf' ? '+\\infty' : '-\\infty'}$ thì $f(x) \\to ${limInfRes.value}$.`] };
            }
          }
        } else {
          // Case 2: Table approaches a finite point `a` from left & right (Notes #6, #17, #18!)
          const limTarget = parseLimitTarget(norm);
          let a = limTarget && Number.isFinite(limTarget.a) ? limTarget.a : NaN;
          if (!Number.isFinite(a)) {
            // Find the tightest inner gap between consecutive x values
            let bestGap = Infinity, bestMid = NaN;
            for (let k = 0; k < sorted.length - 1; k++) {
              const g = sorted[k + 1].x - sorted[k].x;
              if (g > 0 && g < bestGap) { bestGap = g; bestMid = (sorted[k].x + sorted[k + 1].x) / 2; }
            }
            if (Number.isFinite(bestMid)) a = snapCleanLimitVal(bestMid);
          }

          if (Number.isFinite(a)) {
            const leftPts = sorted.filter((p) => p.x < a - 1e-9);
            const rightPts = sorted.filter((p) => p.x > a + 1e-9).reverse(); // closest to `a` LAST

            const inferSide = (pts) => {
              if (pts.length === 0) return null;
              const yLast = pts[pts.length - 1].y;
              const yPrev = pts.length >= 2 ? pts[pts.length - 2].y : yLast;
              if (Math.abs(yLast) >= 500 && Math.abs(yLast) > Math.abs(yPrev) * 1.8 && Math.sign(yLast) === Math.sign(yPrev)) {
                return yLast > 0 ? Infinity : -Infinity;
              }
              return snapCleanLimitVal(yLast);
            };

            const leftLim = inferSide(leftPts);
            const rightLim = inferSide(rightPts);

            // Check if choices are full limit/asymptote statements (Note #6: `infinite-limits-challenge`)
            if (choices.some((c) => /\\lim|tiệm cận/i.test(c.content || c.text || ''))) {
              const matchedStmts = [];
              for (let i = 0; i < choices.length; i++) {
                const cn = normT11Latex(choices[i].content || '');
                const subParts = cn.split(/\s+(?:và|and)\s+/i);
                let allSubOk = true;
                let checkedAny = false;
                for (const part of subParts) {
                  const ls = parseLimitTarget(part);
                  if (ls && Number.isFinite(ls.a) && Math.abs(ls.a - a) < 0.15) {
                    checkedAny = true;
                    const actual = ls.dir === 'left' ? leftLim : (ls.dir === 'right' ? rightLim : (leftLim === rightLim ? leftLim : null));
                    const rhsM = part.match(/=\s*([+-]?\d+(?:\.\d+)?|[+-]?\\infty)\s*\.?\s*\$?$/);
                    if (rhsM) {
                      const rv = /\\infty/.test(rhsM[1]) ? (rhsM[1].startsWith('-') ? -Infinity : Infinity) : Number(rhsM[1]);
                      const ok = (actual === rv) || (Number.isFinite(actual) && Number.isFinite(rv) && Math.abs(actual - rv) < 0.15);
                      if (!ok) allSubOk = false;
                    } else if (/không tồn tại/i.test(part)) {
                      if (actual !== null && Number.isFinite(actual)) allSubOk = false;
                    } else {
                      allSubOk = false;
                    }
                  } else if (/tiệm cận đứng/i.test(part)) {
                    checkedAny = true;
                    const xm = part.match(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
                    const hasInf = leftLim === Infinity || leftLim === -Infinity || rightLim === Infinity || rightLim === -Infinity;
                    if (!xm || !hasInf || Math.abs(Number(xm[1]) - a) > 0.15) allSubOk = false;
                  }
                }
                if (checkedAny && allSubOk) matchedStmts.push(i);
              }
              if (matchedStmts.length > 0) {
                return multipleSelect
                  ? { ok: true, action: 'multi_radio', choiceIndices: matchedStmts, choiceIndex: matchedStmts[0], steps: [`Từ bảng giá trị quanh $x = ${a}$: giới hạn trái $= ${leftLim}$, giới hạn phải $= ${rightLim}$.`] }
                  : { ok: true, action: 'radio', choiceIndex: matchedStmts[0], steps: [`Từ bảng giá trị quanh $x = ${a}$: giới hạn trái $= ${leftLim}$, giới hạn phải $= ${rightLim}$.`] };
              }
            }

            // Direct limit value choice (Notes #17, #18: `$0$`, `$8$`, `Giới hạn không tồn tại`)
            let limRes = { kind: 'dne' };
            const reqDir = limTarget ? limTarget.dir : 'both';
            if (reqDir === 'left' && leftLim !== null) {
              limRes = leftLim === Infinity ? { kind: '+inf', value: Infinity } : leftLim === -Infinity ? { kind: '-inf', value: -Infinity } : { kind: 'finite', value: leftLim };
            } else if (reqDir === 'right' && rightLim !== null) {
              limRes = rightLim === Infinity ? { kind: '+inf', value: Infinity } : rightLim === -Infinity ? { kind: '-inf', value: -Infinity } : { kind: 'finite', value: rightLim };
            } else if (leftLim !== null && rightLim !== null) {
              if (leftLim === Infinity && rightLim === Infinity) limRes = { kind: '+inf', value: Infinity };
              else if (leftLim === -Infinity && rightLim === -Infinity) limRes = { kind: '-inf', value: -Infinity };
              else if (Number.isFinite(leftLim) && Number.isFinite(rightLim) && Math.abs(leftLim - rightLim) < 0.2) {
                limRes = { kind: 'finite', value: snapCleanLimitVal((leftLim + rightLim) / 2) };
              }
            }
            const idx = matchLimitRadio(limRes, choices);
            if (idx !== -1) {
              return {
                ok: true,
                action: 'radio',
                choiceIndex: idx,
                steps: [
                  `Đọc bảng giá trị khi $x \\to ${a}^-$ ($f(x) \\to ${leftLim}$) và khi $x \\to ${a}^+$ ($f(x) \\to ${rightLim}$).`,
                  `Kết luận: ${choices[idx].content}.`
                ]
              };
            }
          }
        }
      }
    }

    // 5.7 Choice-Graphs Limit Matching (`limits-at-infinity-graphical`, `unbounded-limits-graphical`, Notes #2, #8, #10, #12!)
    // Uses EXACT CDN VectorGraphs (`choices[i].vectorGraph`) first, falling back to `![alt]` text, AND collects ALL matches for multi-select!
    if ((slug === 'limits-at-infinity-graphical' || slug === 'unbounded-limits-graphical' ||
        /đồ thị nào biểu diễn/i.test(lc)) &&
        choices.length >= 2 && choices.some((c) => c.vectorGraph || /!\[[^\]]{10,}\]/.test(c.content || ''))) {
      const limSpec = parseLimitTarget(norm);
      const eqM = norm.match(/\\lim[\s\S]*?=\s*([+-]?\d+(?:\.\d+)?|[+-]?\\infty)/);
      if (limSpec && eqM) {
        const wantValStr = eqM[1].trim();
        const wantPosInf = /^\+?\\infty$/.test(wantValStr);
        const wantNegInf = /^-\s*\\infty$/.test(wantValStr);
        const wantNum = (!wantPosInf && !wantNegInf) ? evalExprT11(wantValStr, {}) : NaN;

        const matchedIdxs = [];
        for (let i = 0; i < choices.length; i++) {
          let g = choices[i].vectorGraph || null;
          if (!g) {
            const altM = String(choices[i].content || '').match(/!\[([^\]]+)\]/);
            if (!altM) continue;
            g = parseSingleGraphAlt(altM[1]);
          }
          if (limSpec.dir === 'left' || limSpec.dir === 'right' || limSpec.dir === 'both') {
            const q = queryAnyGraphAtX(g, limSpec.a);
            const sideVal = limSpec.dir === 'left' ? q.leftLim : (limSpec.dir === 'right' ? q.rightLim : (q.leftLim === q.rightLim ? q.leftLim : null));
            if (wantPosInf && sideVal === Infinity) matchedIdxs.push(i);
            else if (wantNegInf && sideVal === -Infinity) matchedIdxs.push(i);
            else if (Number.isFinite(wantNum) && Number.isFinite(sideVal) && Math.abs(sideVal - wantNum) < 0.45) matchedIdxs.push(i);
          } else {
            // Limits at +inf or -inf: check vector limPosInf/limNegInf AND horizontal asymptotes!
            const endVal = getGraphLimitAtInf(g, limSpec.dir);
            if (Number.isFinite(wantNum) && endVal !== null && Math.abs(endVal - wantNum) < 0.45) {
              matchedIdxs.push(i);
            } else if (wantPosInf && endVal === Infinity) {
              matchedIdxs.push(i);
            } else if (wantNegInf && endVal === -Infinity) {
              matchedIdxs.push(i);
            }
          }
        }
        if (matchedIdxs.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án|none of the above/i.test(c.content || c.text || ''));
          if (noneIdx !== -1) matchedIdxs.push(noneIdx);
        }
        if (matchedIdxs.length > 0) {
          const letters = matchedIdxs.map((idx) => String.fromCharCode(65 + idx)).join(', ');
          const steps = [`Phân tích chính xác vector đường tiệm cận và nhánh đồ thị của từng đáp án → Đồ thị [${letters}] thỏa mãn giới hạn đã cho.`];
          return multipleSelect
            ? { ok: true, action: 'multi_radio', choiceIndices: matchedIdxs, choiceIndex: matchedIdxs[0], steps }
            : { ok: true, action: 'radio', choiceIndex: matchedIdxs[0], steps };
        }
      }
    }

    // 5.7b Choice-Graphs Continuity on an Interval (`continuous-functions--graphs`: "Cho đồ thị của hai hàm số f và g. Hỏi hàm số nào liên tục trên [a; b]?")
    if ((slug === 'continuous-functions--graphs' || /hàm số nào liên tục trên/i.test(lc)) &&
        choices.length >= 2 && choices.some((c) => c.vectorGraph || /!\[[^\]]{10,}\]/.test(c.content || ''))) {
      const ivM = norm.replace(/\$|~/g, '').match(/([\[\(])\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*([\]\)])/);
      if (ivM) {
        const u = Number(ivM[2]), v = Number(ivM[3]);
        const closedL = ivM[1] === '[', closedR = ivM[4] === ']';
        const matched = [];
        const diagNotes = [];
        for (let i = 0; i < choices.length; i++) {
          if (choices[i].isNoneOfTheAbove) continue;
          let g = choices[i].vectorGraph || null;
          if (!g) {
            const altM = String(choices[i].content || '').match(/!\[([^\]]+)\]/);
            if (!altM) continue;
            g = parseSingleGraphAlt(altM[1]);
          }
          const discPts = new Set();
          for (const oc of g.openCircles || []) discPts.add(oc.x);
          for (const va of g.vAsymptotes || []) discPts.add(va.x);
          for (const c of g.curves || []) {
            for (const pt of c) {
              if (pt.isOpen) discPts.add(pt.x);
            }
          }
          let isCont = true;
          for (const dx of discPts) {
            if (dx > u + 0.05 && dx < v - 0.05) { isCont = false; break; }
            if (closedL && Math.abs(dx - u) < 0.15) {
              const q = queryAnyGraphAtX(g, u);
              if (q.fVal === null || q.rightLim === null || Math.abs(q.fVal - q.rightLim) > 0.25) { isCont = false; break; }
            }
            if (closedR && Math.abs(dx - v) < 0.15) {
              const q = queryAnyGraphAtX(g, v);
              if (q.fVal === null || q.leftLim === null || Math.abs(q.fVal - q.leftLim) > 0.25) { isCont = false; break; }
            }
          }
          const L = String.fromCharCode(65 + i);
          diagNotes.push(`Đồ thị (${L}): ${isCont ? 'liên tục' : `gián đoạn tại $x \\in \\{${Array.from(discPts).map((x) => roundHalfUpNumber(x, 2)).join('; ')}\\}$`}`);
          if (isCont) matched.push(i);
        }
        if (matched.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có|none/i.test(c.content || ''));
          if (noneIdx !== -1) matched.push(noneIdx);
        }
        if (matched.length > 0) {
          const letters = matched.map((idx) => String.fromCharCode(65 + idx)).join(', ');
          const steps = [
            `Xét tính liên tục của từng đồ thị trên ${ivM[0]}: ${diagNotes.join('; ')}.`,
            `Kết luận chọn đáp án: [${letters}].`
          ];
          return multipleSelect
            ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps }
            : { ok: true, action: 'radio', choiceIndex: matched[0], steps };
        }
      }
    }

    // 5.8 Graphical Limits & Continuity from Exact CDN VectorGraphs (preferred!) OR Alt-Text Fallback!
    const qAlts = extractAllGraphAltsFromQuestion(rawContent, info.graphAlts);
    const stemVectorGraphs = Array.isArray(info.vectorGraphs) && info.vectorGraphs.length > 0
      ? info.vectorGraphs
      : (info.graphieData?.isVectorGraph ? [info.graphieData] : []);
    const parsedGraphs = stemVectorGraphs.length > 0 ? stemVectorGraphs : qAlts.map(parseSingleGraphAlt);

    if (parsedGraphs.length > 0) {
      const graphByName = {};
      for (const g of parsedGraphs) {
        if (g.fnName) graphByName[g.fnName] = g;
      }
      // If prompt names 2 functions ("Hàm $f$ và $g$") and graphs lacked explicit fnName, bind in DOM order!
      if (parsedGraphs.length >= 2 && Object.keys(graphByName).length < 2) {
        const pairNamesM = norm.match(/Hàm(?:\s*số)?\s*\$?\s*([fghkp])\s*\$?\s*và\s*\$?\s*([fghkp])\s*\$?/i);
        if (pairNamesM) {
          if (!graphByName[pairNamesM[1]]) graphByName[pairNamesM[1]] = parsedGraphs[0];
          if (!graphByName[pairNamesM[2]]) graphByName[pairNamesM[2]] = parsedGraphs[1];
        }
      }

      // 5.8-HA Horizontal Asymptotes from Graph (Notes #1, #5: "Đường thẳng nào sau đây là tiệm cận ngang của đồ thị?")
      if (/tiệm cận ngang/i.test(lc) && choices.length >= 2 &&
          choices.some((c) => /^\s*\$?\s*y\s*=\s*[+-]?\d+/i.test(normT11Latex(c.content || c.text || '')))) {
        const g = parsedGraphs[0];
        const haVals = [];
        const addHa = (v) => {
          if (Number.isFinite(v) && !haVals.some((x) => Math.abs(x - v) < 0.2)) haVals.push(v);
        };
        for (const h of g.hAsymptotes || []) addHa(h.y);
        if (Number.isFinite(g.limNegInf)) addHa(g.limNegInf);
        if (Number.isFinite(g.limPosInf)) addHa(g.limPosInf);
        const extractChoiceYs = (ch) => {
          const cn = normT11Latex(ch.content || ch.text || '').replace(/\$/g, '').trim();
          const ys = [];
          for (const m of cn.matchAll(/y\s*=\s*([+-]?\d+(?:\.\d+)?)/gi)) {
            const v = Number(m[1]);
            if (Number.isFinite(v) && !ys.some((u) => Math.abs(u - v) < 0.15)) ys.push(v);
          }
          return ys;
        };
        if (haVals.length > 0) {
          // Prefer exact combined set match (e.g. "$y=0$, $y=-4$" when both 0 and -4 are horizontal asymptotes!)
          const exactIdx = choices.findIndex((ch) => {
            const ys = extractChoiceYs(ch);
            return ys.length === haVals.length && haVals.every((v) => ys.some((y) => Math.abs(y - v) < 0.25));
          });
          if (exactIdx !== -1 && !multipleSelect) {
            return {
              ok: true, action: 'radio', choiceIndex: exactIdx,
              steps: [
                `Đọc giới hạn tại vô cực của đồ thị: tiệm cận ngang ${haVals.map((v) => `$y = ${v}$`).join(', ')}.`,
                `Chọn đáp án đầy đủ: ${choices[exactIdx].content}.`
              ]
            };
          }
          const matched = [];
          for (let i = 0; i < choices.length; i++) {
            const ys = extractChoiceYs(choices[i]);
            if (ys.length === 1 && haVals.some((v) => Math.abs(v - ys[0]) < 0.25)) {
              matched.push(i);
            }
          }
          if (matched.length > 0) {
            const steps = [
              `Đọc giới hạn tại vô cực của đồ thị: tiệm cận ngang ${haVals.map((v) => `$y = ${v}$`).join(', ')}.`,
              `Chọn đáp án: ${matched.map((i) => choices[i].content).join(', ')}.`
            ];
            return multipleSelect
              ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps }
              : { ok: true, action: 'radio', choiceIndex: matched[0], steps };
          }
        }
      }

      // 5.8-VA Vertical Asymptotes from Graph ("Xác định phương trình của tất cả các tiệm cận đứng của đồ thị hàm số.")
      if (/tiệm cận đứng/i.test(lc) && choices.length >= 2 &&
          choices.some((c) => /^\s*\$?\s*x\s*=\s*[+-]?\d+/i.test(normT11Latex(c.content || c.text || '')))) {
        const g = parsedGraphs[0];
        const vaVals = [];
        const addVa = (v) => {
          if (Number.isFinite(v) && !vaVals.some((x) => Math.abs(x - v) < 0.2)) vaVals.push(v);
        };
        for (const v of g.vAsymptotes || []) addVa(v.x);
        const extractChoiceXs = (ch) => {
          const cn = normT11Latex(ch.content || ch.text || '').replace(/\$/g, '').trim();
          const xs = [];
          for (const m of cn.matchAll(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/gi)) {
            const v = Number(m[1]);
            if (Number.isFinite(v) && !xs.some((u) => Math.abs(u - v) < 0.15)) xs.push(v);
          }
          return xs;
        };
        // Also verify candidate x values via queryAnyGraphAtX in case a VA was un-dashed
        for (const ch of choices) {
          for (const xv of extractChoiceXs(ch)) {
            const q = queryAnyGraphAtX(g, xv);
            if (q && (q.va || q.leftLim === Infinity || q.leftLim === -Infinity || q.rightLim === Infinity || q.rightLim === -Infinity)) {
              addVa(xv);
            }
          }
        }
        if (vaVals.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có|không tồn tại|none/i.test(c.content || c.text || ''));
          if (noneIdx !== -1) {
            return {
              ok: true, action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndex: noneIdx, choiceIndices: [noneIdx],
              steps: ['Đồ thị không có nhánh tiến ra $\\pm\\infty$ tại điểm hữu hạn nào → Không có tiệm cận đứng.']
            };
          }
        } else {
          const exactIdx = choices.findIndex((ch) => {
            const xs = extractChoiceXs(ch);
            return xs.length === vaVals.length && vaVals.every((v) => xs.some((x) => Math.abs(x - v) < 0.25));
          });
          if (exactIdx !== -1 && !multipleSelect) {
            return {
              ok: true, action: 'radio', choiceIndex: exactIdx,
              steps: [
                `Từ đồ thị vector phát hiện các đường tiệm cận đứng: ${vaVals.map((v) => `$x = ${v}$`).join(', ')}.`,
                `Chọn đáp án: ${choices[exactIdx].content}.`
              ]
            };
          }
          const matched = [];
          for (let i = 0; i < choices.length; i++) {
            const xs = extractChoiceXs(choices[i]);
            if (xs.length >= 1 && xs.every((x) => vaVals.some((v) => Math.abs(v - x) < 0.25))) {
              matched.push(i);
            }
          }
          if (matched.length > 0) {
            const steps = [
              `Từ đồ thị vector phát hiện các đường tiệm cận đứng: ${vaVals.map((v) => `$x = ${v}$`).join(', ')}.`,
              `Chọn đáp án: ${matched.map((i) => choices[i].content).join(', ')}.`
            ];
            return multipleSelect
              ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps }
              : { ok: true, action: 'radio', choiceIndex: matched[0], steps };
          }
        }
      }

      // 5.8-INF-SUM Combined arithmetic of limits at +∞ and -∞ on graph (Note #10: `\lim_{x\to+\infty} f(x) + \lim_{x\to-\infty} f(x)`)
      if ((widgetType === 'numeric' || widgetType === 'expression' || (widgetType === 'radio' && choices.length >= 2)) &&
          (info.inputCount || 0) <= 1 &&
          /\\lim[\s\S]*?-\\infty/.test(norm) && /\\lim[\s\S]*?\+\\infty/.test(norm)) {
        const g = parsedGraphs[0];
        const lNeg = getGraphLimitAtInf(g, '-inf');
        const lPos = getGraphLimitAtInf(g, '+inf');
        if (Number.isFinite(lNeg) && Number.isFinite(lPos)) {
          // Extract the math span containing both \lim terms and evaluate it directly!
          const limExprM = norm.match(/\$([^$]*\\lim[^$]*\\lim[^$]*)\$/);
          let val = NaN;
          if (limExprM) {
            let e = limExprM[1]
              .replace(/\\lim_\{[^}]*-\s*\\infty[^}]*\}\s*[a-zA-Z]\s*\(\s*[a-zA-Z]\s*\)/g, `(${lNeg})`)
              .replace(/\\lim_\{[^}]*\+?\s*\\infty[^}]*\}\s*[a-zA-Z]\s*\(\s*[a-zA-Z]\s*\)/g, `(${lPos})`)
              .replace(/=\s*$/, '');
            val = evalExprT11(e, {});
          }
          if (!Number.isFinite(val)) val = lPos + lNeg;
          if (Number.isFinite(val)) {
            return buildAnswerPlan(snapCleanLimitVal(val), {
              widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
              steps: [
                `Từ đồ thị: $\\lim_{x\\to +\\infty} f(x) = ${lPos}$ và $\\lim_{x\\to -\\infty} f(x) = ${lNeg}$.`,
                `Giá trị biểu thức giới hạn = $${snapCleanLimitVal(val)}$.`
              ]
            });
          }
        }
      }

      // 5.8-INF2 Two-Input Limits at -∞ and +∞ (Note #11: `\lim_{x\to -\infty} f(x) = [[1]]`, `\lim_{x\to +\infty} f(x) = [[2]]`)
      if ((widgetType === 'multi_widget' || (info.inputCount || 0) >= 2) &&
          /\\lim[\s\S]*?-\\infty/.test(norm) && /\\lim[\s\S]*?\+?\\infty/.test(norm)) {
        const g = parsedGraphs[0];
        const lNeg = getGraphLimitAtInf(g, '-inf');
        const lPos = getGraphLimitAtInf(g, '+inf');
        if (Number.isFinite(lNeg) && Number.isFinite(lPos)) {
          const negPos = norm.indexOf('-\\infty');
          const posPos = norm.search(/(?:\+|\\to\s*)\\infty/);
          const ordered = negPos <= posPos ? [lNeg, lPos] : [lPos, lNeg];
          const strs = ordered.map((v) => String(snapCleanLimitVal(v)));
          return {
            ok: true,
            action: 'multi_widget',
            inputs: strs,
            expressions: strs.map((s) => ({ latex: s, keystrokes: buildKeystrokes(s) })),
            steps: [
              `Đọc hành vi hai đầu đồ thị tại vô cực: $\\lim_{x\\to -\\infty} = ${lNeg}$ và $\\lim_{x\\to +\\infty} = ${lPos}$.`,
              `Điền kết quả theo thứ tự: ${strs.join(' ; ')}.`
            ]
          };
        }
      }

      // 5.8a Analyze continuity at a point graphically (`analyze-continuity-at-a-point-graphically`)
      if (slug === 'analyze-continuity-at-a-point-graphically' ||
          (choices.some((c) => /liên tục tại/i.test(c.content || '')) && choices.some((c) => /xác định tại/i.test(c.content || '')))) {
        const ptM = norm.match(/x\s*(?:=|\\to)\s*([+-]?\d+(?:\.\d+)?)/) ||
          (choices[0] && normT11Latex(choices[0].content || '').match(/x\s*(?:=|\\to)\s*([+-]?\d+(?:\.\d+)?)/));
        if (ptM) {
          const a = Number(ptM[1]);
          const q = queryAnyGraphAtX(parsedGraphs[0], a);
          const leftOk = q.leftLim !== null && Number.isFinite(q.leftLim);
          const rightOk = q.rightLim !== null && Number.isFinite(q.rightLim);
          const bothSidesOk = leftOk && rightOk;
          const twoSidedOk = bothSidesOk && Math.abs(q.leftLim - q.rightLim) < 1e-3;
          const definedOk = q.fVal !== null && Number.isFinite(q.fVal);
          const contOk = twoSidedOk && definedOk && Math.abs(q.fVal - q.leftLim) < 1e-3;

          const selected = [];
          for (let i = 0; i < choices.length; i++) {
            const ct = String(choices[i].content || '').toLowerCase();
            if (!ct) continue;
            if (/cả hai giới hạn|đều tồn tại/.test(ct)) { if (bothSidesOk) selected.push(i); }
            else if (/\\lim.*tồn tại/.test(ct) && !/\^\{?[+-]\}?/.test(ct)) { if (twoSidedOk) selected.push(i); }
            else if (/xác định tại/.test(ct)) { if (definedOk) selected.push(i); }
            else if (/liên tục tại/.test(ct)) { if (contOk) selected.push(i); }
          }
          if (selected.length === 0) {
            const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có.*đúng|none of/i.test(c.content || ''));
            if (noneIdx !== -1) selected.push(noneIdx);
          }
          if (selected.length > 0) {
            return {
              ok: true,
              action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndex: selected[0],
              choiceIndices: selected,
              steps: [
                `Tại $x = ${a}$: giới hạn trái $= ${leftOk ? q.leftLim : 'KTT'}$, giới hạn phải $= ${rightOk ? q.rightLim : 'KTT'}$, $f(${a}) = ${definedOk ? q.fVal : 'KXD'}$.`,
                `Kết luận chọn các phát biểu đúng: [${selected.map((i) => String.fromCharCode(65 + i)).join(', ')}].`
              ]
            };
          }
        }
      }

      // 5.8b Continuous on which interval (`continuous-functions--graphs`)
      if (slug === 'continuous-functions--graphs' ||
          (choices.some((c) => /\[\s*[+-]?\d+\s*[;,]\s*[+-]?\d+\s*\]/.test(normT11Latex(c.content || ''))))) {
        const g = parsedGraphs[0];
        const discPts = new Set();
        for (const oc of g.openCircles || []) discPts.add(oc.x);
        for (const va of g.vAsymptotes || []) discPts.add(va.x);
        for (const c of g.curves || []) {
          for (const pt of c) {
            if (pt.isOpen) discPts.add(pt.x);
          }
        }
        const selected = [];
        for (let i = 0; i < choices.length; i++) {
          const cn = normT11Latex(choices[i].content || '').replace(/\$/g, '').replace(/~/g, '');
          const im = cn.match(/([\[\(])\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*([\]\)])/);
          if (!im) continue;
          const u = Number(im[2]), v = Number(im[3]);
          const closedL = im[1] === '[', closedR = im[4] === ']';
          let ok = true;
          for (const dx of discPts) {
            if (dx > u + 1e-6 && dx < v - 1e-6) { ok = false; break; }
            if (closedL && Math.abs(dx - u) < 1e-6) {
              const q = queryAnyGraphAtX(g, u);
              if (q.fVal === null || q.rightLim === null || Math.abs(q.fVal - q.rightLim) > 1e-3) { ok = false; break; }
            }
            if (closedR && Math.abs(dx - v) < 1e-6) {
              const q = queryAnyGraphAtX(g, v);
              if (q.fVal === null || q.leftLim === null || Math.abs(q.fVal - q.leftLim) > 1e-3) { ok = false; break; }
            }
          }
          if (ok) selected.push(i);
        }
        if (selected.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có|none/i.test(c.content || ''));
          if (noneIdx !== -1) selected.push(noneIdx);
        }
        if (selected.length > 0) {
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndex: selected[0],
            choiceIndices: selected,
            steps: [
              `Các điểm gián đoạn trên đồ thị: $x \\in \\{${Array.from(discPts).join('; ')}\\}$.`,
              `Các đoạn/khoảng liên tục hợp lệ: ${selected.map((i) => choices[i].content).join(', ')}.`
            ]
          };
        }
      }

      // 5.8c General Statement Verification on Graph (`connecting-limits-and-graphical-behavior`, `unbounded-limits-graphical`, Quiz-1, Notes #1, #9, #13!)
      const hasLimChoices = choices.filter((c) => /\\lim|tiệm cận|[fgh]\s*\(\s*[+-]?\d/i.test(c.content || c.text || '')).length >= 2;
      if (slug === 'connecting-limits-and-graphical-behavior' || hasLimChoices) {
        const g = parsedGraphs[0];
        const selected = [];
        const checkSingleStatementOnGraph = (stmtRaw) => {
          const cn = normT11Latex(stmtRaw || '').trim();
          const clc = cn.toLowerCase();
          const ls = parseLimitTarget(cn);
          if (ls) {
            let actual = null;
            if (ls.dir === '+inf' || ls.dir === '-inf') {
              actual = getGraphLimitAtInf(g, ls.dir);
            } else if (Number.isFinite(ls.a)) {
              const q = queryAnyGraphAtX(g, ls.a);
              if (ls.dir === 'left') actual = q.leftLim;
              else if (ls.dir === 'right') actual = q.rightLim;
              else if (q.leftLim !== null && q.rightLim !== null) {
                if (q.leftLim === q.rightLim) actual = q.leftLim;
                else if (Number.isFinite(q.leftLim) && Number.isFinite(q.rightLim) && Math.abs(q.leftLim - q.rightLim) < 0.2) {
                  actual = (q.leftLim + q.rightLim) / 2;
                }
              }
            }
            const rhsM = cn.match(/=\s*([+-]?\d+(?:\.\d+)?|[+-]?\\infty)\s*\.?\s*\$?\.?\s*$/);
            if (rhsM) {
              const rhsVal = /\\infty/.test(rhsM[1]) ? (rhsM[1].startsWith('-') ? -Infinity : Infinity) : Number(rhsM[1]);
              return actual !== null && ((actual === rhsVal) || (Number.isFinite(actual) && Number.isFinite(rhsVal) && Math.abs(actual - rhsVal) < 0.25));
            }
            if (/dương vô cực|\+∞/.test(clc)) return actual === Infinity;
            if (/âm vô cực|-∞/.test(clc)) return actual === -Infinity;
            if (/vô cực|không bị chặn|unbounded/.test(clc)) return actual === Infinity || actual === -Infinity;
            if (/không tồn tại|does not exist/.test(clc)) return actual === null || !Number.isFinite(actual);
            if (/tồn tại/.test(clc)) return actual !== null && Number.isFinite(actual);
            return false;
          }
          // Check tiệm cận ngang / đứng statements
          if (/tiệm cận ngang/i.test(clc)) {
            const ym = cn.match(/y\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
            if (!ym) return false;
            const yv = Number(ym[1]);
            return (g.hAsymptotes || []).some((h) => Math.abs(h.y - yv) < 0.25) ||
              (Number.isFinite(g.limNegInf) && Math.abs(g.limNegInf - yv) < 0.25) ||
              (Number.isFinite(g.limPosInf) && Math.abs(g.limPosInf - yv) < 0.25);
          }
          if (/tiệm cận đứng/i.test(clc)) {
            const xm = cn.match(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
            return Boolean(xm && (g.vAsymptotes || []).some((v) => Math.abs(v.x - Number(xm[1])) < 0.25));
          }
          // Check f(a) = b
          const fm = cn.match(/[a-zA-Z]\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*=\s*([+-]?\d+(?:\.\d+)?)/);
          if (fm) {
            const q = queryAnyGraphAtX(g, Number(fm[1]));
            return q.fVal !== null && Math.abs(q.fVal - Number(fm[2])) < 0.25;
          }
          return false;
        };

        for (let i = 0; i < choices.length; i++) {
          const rawC = String(choices[i].content || choices[i].text || '');
          if (!rawC || choices[i].isNoneOfTheAbove || /không có đáp án|không có phát biểu|không có câu|none of the above/i.test(rawC)) continue;
          // Reject false reasoning "vì lim(-∞) != lim(+∞) nên đồ thị không có tiệm cận ngang" whenever graph has horizontal asymptotes!
          if (/nên đồ thị không có tiệm cận ngang/i.test(rawC)) {
            if ((g.hAsymptotes && g.hAsymptotes.length > 0) || Number.isFinite(g.limNegInf) || Number.isFinite(g.limPosInf)) continue;
          }
          const parts = rawC.split(/\s+(?:và|and)\s+/i);
          if (parts.length > 1) {
            if (parts.every((p) => checkSingleStatementOnGraph(p))) selected.push(i);
          } else if (checkSingleStatementOnGraph(rawC)) {
            selected.push(i);
          }
        }
        if (selected.length === 0) {
          const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có đáp án|không có phát biểu|không có câu|none of the above/i.test(c.content || ''));
          if (noneIdx !== -1) selected.push(noneIdx);
        }
        if (selected.length > 0) {
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndex: selected[0],
            choiceIndices: selected,
            steps: [`Kiểm chứng từng mệnh đề giới hạn đối chiếu trực tiếp với vector đồ thị → chọn: [${selected.map((i) => String.fromCharCode(65 + i)).join(', ')}].`]
          };
        }
      }

      // 5.8d Single-Graph or Combined-Graph Expression Limit (`limits-intro`, `two-sided-limits-from-graphs`, `one-sided-limits-from-graphs`, `limits-of-combined-functions-sums`, `limits-of-combined-functions-graphs`, Notes #14, #15, #16!)
      const limSpec = parseLimitTarget(norm);
      if (limSpec && Number.isFinite(limSpec.a)) {
        const a = limSpec.a;
        const expr = (limSpec.expr || '').trim();
        // Identify all function names referenced in `expr` (handles `0.5h(x)`, `2f(x)`, `f(x)/g(x)` with NO word boundary after digits!)
        const exprFnNames = Array.from(new Set(Array.from(expr.matchAll(/(?<![a-zA-Z\\])([fghkp])\s*\(/g)).map((m) => m[1])));
        const activeFnMap = { ...graphByName };
        if (parsedGraphs.length === 1 && exprFnNames.length === 1 && !activeFnMap[exprFnNames[0]]) {
          activeFnMap[exprFnNames[0]] = parsedGraphs[0];
        } else if (parsedGraphs.length >= 2 && exprFnNames.length >= 2) {
          for (let k = 0; k < exprFnNames.length && k < parsedGraphs.length; k++) {
            if (!activeFnMap[exprFnNames[k]]) activeFnMap[exprFnNames[k]] = parsedGraphs[k];
          }
        }

        const hasCompositeExpr = expr && exprFnNames.length >= 1 && exprFnNames.every((nm) => Boolean(activeFnMap[nm])) &&
          (exprFnNames.length >= 2 || !/^[fghkp]\s*\(\s*[a-zA-Z]\s*\)$/.test(expr));

        if (hasCompositeExpr) {
          const evalCombinedSide = (side) => {
            const ast = parseLatexToAST(expr, { abstractFns: new Set(Object.keys(activeFnMap)) });
            const fnTbl = {};
            for (const [nm, g] of Object.entries(activeFnMap)) {
              fnTbl[nm] = (xVal) => {
                const q = queryAnyGraphAtX(g, xVal);
                return side === 'left' ? q.leftLim : q.rightLim;
              };
            }
            return evalAST(ast, { [limSpec.variable]: a }, fnTbl);
          };
          const L = evalCombinedSide('left');
          const R = evalCombinedSide('right');
          let limRes;
          if (limSpec.dir === 'left') limRes = Number.isFinite(L) ? { kind: 'finite', value: L } : { kind: 'dne' };
          else if (limSpec.dir === 'right') limRes = Number.isFinite(R) ? { kind: 'finite', value: R } : { kind: 'dne' };
          else if (Number.isFinite(L) && Number.isFinite(R) && Math.abs(L - R) < 0.08) limRes = { kind: 'finite', value: snapCleanLimitVal((L + R) / 2) };
          else limRes = { kind: 'dne' };

          if (widgetType === 'radio') {
            const idx = matchLimitRadio(limRes, choices, { fromGraph: true });
            if (idx !== -1) {
              return {
                ok: true, action: 'radio', choiceIndex: idx,
                steps: [
                  `Đọc giới hạn trái và phải từ đồ thị tại $x = ${a}$ và thay vào biểu thức $${expr}$.`,
                  `Giới hạn trái $= ${Number.isFinite(L) ? roundHalfUpNumber(L, 4) : 'KTT'}$, giới hạn phải $= ${Number.isFinite(R) ? roundHalfUpNumber(R, 4) : 'KTT'}$ → ${choices[idx].content}.`
                ]
              };
            }
          } else if (limRes.kind === 'finite') {
            return buildAnswerPlan(limRes.value, { widgetType, choices, steps: [`Tính giới hạn biểu thức $${expr}$ tại $x = ${a}$ từ đồ thị → $${roundHalfUpNumber(limRes.value, 4)}$.`] });
          }
        } else {
          // Single plain function graph (`\lim f(x)`)
          const g = parsedGraphs[0];
          const q = queryAnyGraphAtX(g, a);
          let limRes = { kind: 'dne' };
          if (limSpec.dir === 'left') {
            if (q.leftLim === Infinity) limRes = { kind: '+inf', value: Infinity };
            else if (q.leftLim === -Infinity) limRes = { kind: '-inf', value: -Infinity };
            else if (q.leftLim !== null && Number.isFinite(q.leftLim)) limRes = { kind: 'finite', value: q.leftLim };
          } else if (limSpec.dir === 'right') {
            if (q.rightLim === Infinity) limRes = { kind: '+inf', value: Infinity };
            else if (q.rightLim === -Infinity) limRes = { kind: '-inf', value: -Infinity };
            else if (q.rightLim !== null && Number.isFinite(q.rightLim)) limRes = { kind: 'finite', value: q.rightLim };
          } else {
            if (q.leftLim === Infinity && q.rightLim === Infinity) limRes = { kind: '+inf', value: Infinity };
            else if (q.leftLim === -Infinity && q.rightLim === -Infinity) limRes = { kind: '-inf', value: -Infinity };
            else if (q.leftLim !== null && q.rightLim !== null && Number.isFinite(q.leftLim) && Number.isFinite(q.rightLim) && Math.abs(q.leftLim - q.rightLim) < 0.08) {
              limRes = { kind: 'finite', value: (q.leftLim + q.rightLim) / 2 };
            }
          }
          const oc = q.matchingOpens && q.matchingOpens[0];
          if (oc && (oc.justBelow || oc.justAbove) && choices.length >= 2) {
            let bestIdx = -1, bestDist = Infinity;
            for (let i = 0; i < choices.length; i++) {
              const v = parseNumberLatex(choices[i].content || '');
              if (!Number.isFinite(v)) continue;
              const okSide = oc.justBelow ? (v < oc.y && v > oc.y - 1.0) : (v > oc.y && v < oc.y + 1.0);
              if (okSide && Math.abs(v - oc.y) < bestDist) { bestDist = Math.abs(v - oc.y); bestIdx = i; }
            }
            if (bestIdx !== -1) {
              return {
                ok: true, action: 'radio', choiceIndex: bestIdx,
                steps: [`Đồ thị tiến tới vòng tròn mở tại $x = ${a}$ nằm ngay ${oc.justBelow ? 'dưới' : 'trên'} $y = ${oc.y}$ → chọn ${choices[bestIdx].content}.`]
              };
            }
          }
          if (widgetType === 'radio') {
            const idx = matchLimitRadio(limRes, choices, { fromGraph: true });
            if (idx !== -1) {
              return {
                ok: true, action: 'radio', choiceIndex: idx,
                steps: [
                  `Đọc đồ thị tại $x = ${a}$: giới hạn trái $= ${q.leftLim}$, giới hạn phải $= ${q.rightLim}$.`,
                  `Kết luận: ${choices[idx].content}.`
                ]
              };
            }
          } else if (limRes.kind === 'finite') {
            return buildAnswerPlan(limRes.value, { widgetType, choices, steps: [`Từ đồ thị ta đọc được giới hạn bằng $${roundHalfUpNumber(limRes.value, 4)}$.`] });
          }
        }
      }
    }

    // 5.8e Given scalar limit equations (`\lim_{x->a} f(x) = L1`, `\lim_{x->a} g(x) = L2` -> compute `\lim_{x->a} [2f(x) - 3g(x)]`)
    const givenLimVals = {};
    for (const m of norm.matchAll(/\\lim(?:\s*\\limits)?\s*_\{[^}]+\}\s*([fghkp])\s*\(\s*[a-z]\s*\)\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/g)) {
      const lv = evalExprT11(m[2], {});
      if (Number.isFinite(lv)) givenLimVals[m[1]] = lv;
    }
    if (Object.keys(givenLimVals).length >= 1) {
      // Find the target (last) \lim expression without `= <number>`
      const allLims = Array.from(norm.matchAll(/(?:\\lim(?:\s*\\limits)?\s*_|\\underset\s*)/g));
      if (allLims.length >= 2) {
        const lastIdx = allLims[allLims.length - 1].index;
        const targetLim = parseLimitTarget(norm.slice(lastIdx));
        if (targetLim && targetLim.expr) {
          const fnTbl = {};
          for (const [nm, val] of Object.entries(givenLimVals)) fnTbl[nm] = () => val;
          const ast = parseLatexToAST(targetLim.expr, { abstractFns: new Set(Object.keys(givenLimVals)) });
          const ans = evalAST(ast, { [targetLim.variable || 'x']: targetLim.a }, fnTbl);
          if (Number.isFinite(ans)) {
            return buildAnswerPlan(ans, {
              widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
              steps: [
                `Áp dụng quy tắc tính giới hạn tổng/hiệu/tích/thương với ${Object.entries(givenLimVals).map(([k, v]) => `$\\lim ${k}(x) = ${v}$`).join(', ')}.`,
                `Thay vào biểu thức $${targetLim.expr}$ thu được $${formatExactNumberT11(ans)?.plainNumeric || roundHalfUpNumber(ans, 4)}$.`
              ]
            });
          }
        }
      }
    }

    // 5.9 Universal Algebraic Limit Evaluator (all algebraic Ch5 exercises!)
    const limSpec = parseLimitTarget(norm);
    if (limSpec) {
      const fns = extractNamedFunctionsT11(norm);
      const v = limSpec.variable || 'x';
      let evalFn = null;

      // Check if expression is a named function call like g(x) or f(x) or h(x)
      const callOnlyM = limSpec.expr.match(/^([fghkp])\s*\(\s*([a-zA-Z])\s*\)$/);
      const referencedAbstractFns = Array.from(new Set(Array.from((limSpec.expr || '').matchAll(/(?<![a-zA-Z\\])([fghkp])\s*\(/g)).map((m) => m[1])));
      const hasUndefinedGraphFn = referencedAbstractFns.some((nm) => !fns[nm]);
      if (callOnlyM && fns[callOnlyM[1]]) {
        const def = fns[callOnlyM[1]];
        evalFn = (x) => evalFnDefAt(def, x);
      } else if (limSpec.expr && !hasUndefinedGraphFn) {
        const ast = parseLatexToAST(limSpec.expr, { abstractFns: new Set(Object.keys(fns)) });
        const fnTbl = {};
        for (const [nm, def] of Object.entries(fns)) {
          fnTbl[nm] = (xVal) => evalFnDefAt(def, xVal);
        }
        evalFn = (x) => evalAST(ast, { [v]: x }, fnTbl);
      } else if (!limSpec.expr && Object.values(fns)[0]) {
        const def = Object.values(fns)[0];
        evalFn = (x) => evalFnDefAt(def, x);
      }

      if (evalFn) {
        const res = computeLimitNumeric(evalFn, limSpec.dir, limSpec.a);
        const dirLabel = limSpec.dir === '+inf' ? '+\\infty' : limSpec.dir === '-inf' ? '-\\infty'
          : limSpec.dir === 'left' ? `${limSpec.targetRaw}^-` : limSpec.dir === 'right' ? `${limSpec.targetRaw}^+` : limSpec.targetRaw;
        if (widgetType === 'radio') {
          const idx = matchLimitRadio(res, choices);
          if (idx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: idx,
              steps: [
                `Tính giới hạn $\\lim_{${v}\\to ${dirLabel}} (${limSpec.expr})$.`,
                `Kết quả: ${res.kind === 'finite' ? `$${formatExactNumberT11(res.value)?.latex || roundHalfUpNumber(res.value, 4)}$` : choices[idx].content}.`
              ]
            };
          }
        } else if (res.kind === 'finite') {
          const fmt = formatExactNumberT11(res.value, { roundingDecimals: detectRoundingDecimals(rawContent) });
          if (fmt) {
            return {
              ok: true,
              action: 'input',
              latex: fmt.latex,
              plainNumeric: fmt.plainNumeric,
              keystrokes: fmt.keystrokes,
              steps: [
                `Tính giới hạn $\\lim_{${v}\\to ${dirLabel}} (${limSpec.expr})$.`,
                `Kết quả chính xác: $${fmt.latex}$.`
              ]
            };
          }
        }
      }
    }

    return null;
  }

  // =========================================================================
  // 9. CHAPTER 6 SOLVER — Hàm số mũ & Hàm số lôgarit (23 exercises!)
  // =========================================================================
  function solveCh6ExponentialsAndLogs(rawContent, choices, multipleSelect, slug, widgetType, info) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();
    const roundDec = detectRoundingDecimals(rawContent);

    // 6.1 Graphing Logarithm / Exponential (`graphs-of-exponentials-and-logarithms` — `grapher` widget!)
    if (widgetType === 'radio' && choices.some((c) => c.vectorGraph) && /đồ thị nào|hình nào/i.test(lc)) {
      const equations = Array.from(norm.matchAll(/(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*([^\n$]+)/g));
      const target = equations[equations.length - 1]?.[1]?.trim().replace(/\.\s*$/, '');
      if (target) {
        const ast = parseLatexToAST(target), scores = [];
        for (let i = 0; i < choices.length; i++) {
          const graph = choices[i].vectorGraph;
          if (!graph) continue;
          let error = 0, count = 0;
          const xr = graph.range?.[0] || [-10, 10], yr = graph.range?.[1] || [-10, 10];
          for (const x of [-8, -6, -4, -2, -1, 0, 1, 2, 3, 4, 6, 8]) {
            const y = evalAST(ast, { x });
            if (!Number.isFinite(y) || x <= xr[0] || x >= xr[1] || y <= yr[0] || y >= yr[1]) continue;
            const read = queryAnyGraphAtX(graph, x);
            const actual = read.fVal ?? read.leftLim ?? read.rightLim;
            count++;
            error += Number.isFinite(actual) ? Math.min(2, Math.abs(actual - y) / Math.max(1, Math.abs(y))) : 2;
          }
          if (count >= 4) scores.push({ index: i, error: error / count });
        }
        scores.sort((a, b) => a.error - b.error);
        if (scores.length >= 2 && scores[0].error < 0.08 && scores[1].error - scores[0].error > 0.15) {
          return { ok: true, action: 'radio', choiceIndex: scores[0].index,
            steps: [`Đồ thị cần chọn là $y=${target}$ (hàm ở câu hỏi cuối, khác đồ thị tham chiếu nếu có).`,
              'Đối chiếu các điểm và miền xác định với từng hình đáp án; chọn hình khớp giá trị hàm.'] };
        }
      }
    }
    if (widgetType === 'grapher') {
      const allEqs = Array.from(norm.matchAll(/(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*([^\n$]+)/g));
      const eqM = allEqs[allEqs.length - 1] || null;
      if (eqM) {
        const rhs = eqM[1].trim().replace(/\.\s*$/, '');
        const isLog = /\\log|\\ln/.test(rhs);
        const ast = parseLatexToAST(rhs);
        const range = (info.grapher && info.grapher.range) || [[-10, 10], [-10, 10]];
        const [xMin, xMax] = range[0], [yMin, yMax] = range[1];
        const xMid = Math.round((xMin + xMax) / 2);
        const yMid = Math.round((yMin + yMax) / 2);
        const inRange = (x, y) => Number.isFinite(x) && Number.isFinite(y) && x >= xMin && x <= xMax && y >= yMin && y <= yMax;

        if (isLog) {
          // Parse y = a * log_b(c*x + d) + k -> find vertical asymptote x = x0 where arg = 0
          const logArgM = rhs.match(/\\(?:log(?:_\{?([^}\s(]+)\}?)?|ln)\s*(?:\(([^)]+)\)|\{([^}]+)\})/);
          let x0 = 0;
          if (logArgM && (logArgM[2] || logArgM[3])) {
            const argAst = parseLatexToAST(logArgM[2] || logArgM[3]);
            const v0 = evalAST(argAst, { x: 0 }), v1 = evalAST(argAst, { x: 1 });
            if (Number.isFinite(v0) && Number.isFinite(v1) && Math.abs(v1 - v0) > 1e-9) {
              x0 = -v0 / (v1 - v0);
            }
          }
          // Search for 2 exact integer grid points (x, y) in range!
          const gridPts = [];
          for (let x = xMin; x <= xMax; x++) {
            if (Math.abs(x - x0) < 1e-6) continue;
            const y = evalAST(ast, { x });
            if (inRange(x, y) && Math.abs(y - Math.round(y)) < 1e-6) {
              gridPts.push([x, Math.round(y)]);
            }
          }
          // If fewer than 2 integer points, check half-integers
          if (gridPts.length < 2) {
            for (let x = xMin; x <= xMax; x += 0.5) {
              if (Math.abs(x - x0) < 1e-6) continue;
              const y = evalAST(ast, { x });
              if (inRange(x, y) && Math.abs(y * 2 - Math.round(y * 2)) < 1e-6 && !gridPts.some((p) => Math.abs(p[0] - x) < 1e-6)) {
                gridPts.push([x, Math.round(y * 2) / 2]);
              }
            }
          }
          if (gridPts.length >= 2) {
            const pts = [gridPts[0], gridPts[1]];
            const asym = [[x0, yMid], [x0, Math.min(yMax, yMid + 2)]];
            return {
              ok: true,
              action: 'grapher',
              plotType: 'logarithm',
              coords: pts,
              asymptote: asym,
              steps: [
                `Hàm số lôgarit $y = ${rhs}$ có đường tiệm cận đứng $x = ${x0}$.`,
                `Hai điểm tọa độ nguyên thuộc đồ thị: $(${pts[0][0]}; ${pts[0][1]})$ và $(${pts[1][0]}; ${pts[1][1]})$.`
              ]
            };
          }
        } else {
          // Exponential y = a * b^(cx+d) + k -> find true horizontal asymptote y = k (check stabilization at +inf or -inf)
          const yP1 = evalAST(ast, { x: 40 }), yP2 = evalAST(ast, { x: 50 });
          const yN1 = evalAST(ast, { x: -40 }), yN2 = evalAST(ast, { x: -50 });
          let k = 0;
          if (Number.isFinite(yP1) && Number.isFinite(yP2) && Math.abs(yP1 - yP2) < 1e-3) k = yP2;
          else if (Number.isFinite(yN1) && Number.isFinite(yN2) && Math.abs(yN1 - yN2) < 1e-3) k = yN2;
          // Remove the exponential term symbolically to preserve decimal shifts exactly.
          const removeExp = (node) => {
            if (!node || typeof node !== 'object') return node;
            if (node.op === '^' && !Number.isFinite(evalAST(node.r, {})) && Number.isFinite(evalAST(node.l, {}))) return { op: 'num', v: 0 };
            if (node.op === 'fn' && node.fn === 'exp') return { op: 'num', v: 0 };
            const out = { ...node };
            for (const key of ['l', 'r', 'a']) if (node[key]) out[key] = removeExp(node[key]);
            return out;
          };
          const exactShift = evalAST(removeExp(ast), {});
          if (Number.isFinite(exactShift)) k = exactShift;
          const gridPts = [];
          for (let x = xMin; x <= xMax; x++) {
            const y = evalAST(ast, { x });
            if (inRange(x, y) && Math.abs(y - k) > 1e-6 && Math.abs(y - Math.round(y)) < 1e-9) gridPts.push([x, Math.round(y)]);
          }
          gridPts.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - Math.abs(b[0]) - Math.abs(b[1]));
          if (gridPts.length < 2) for (let x = xMin; x <= xMax; x += 0.5) {
            const y = evalAST(ast, { x });
            if (inRange(x, y) && Math.abs(y - k) > 1e-6 && Math.abs(y * 2 - Math.round(y * 2)) < 1e-9 &&
                !gridPts.some((p) => p[0] === x)) gridPts.push([x, Math.round(y * 2) / 2]);
          }
          if (gridPts.length >= 2) {
            const pts = [gridPts[0], gridPts[1]];
            return {
              ok: true,
              action: 'grapher',
              plotType: 'exponential',
              coords: pts,
              asymptote: [[xMid, k], [Math.min(xMax, xMid + 2), k]],
              steps: [
                `Hàm số mũ $y = ${rhs}$ có đường tiệm cận ngang $y = ${k}$.`,
                `Hai điểm thuộc đồ thị: $(${pts[0][0]}; ${pts[0][1]})$ và $(${pts[1][0]}; ${pts[1][1]})$.`
              ]
            };
          }
        }
      }
    }

    // 6.1b Radio Graph Matching for Exponential / Logarithm Transformations (`graphs-of-exponentials-and-logarithms` radio variant!)
    if (widgetType === 'radio' && choices.length >= 2 &&
        /(?:đồ thị nào|hình nào)[^?\n]*(?:biểu diễn|tương ứng với)\s*hàm số/i.test(lc) &&
        /\\log|\\ln|\^/.test(norm)) {
      const eqMatches = Array.from(norm.matchAll(/(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*([^$\n?]+)/g));
      const eqM = eqMatches.length > 0 ? eqMatches[eqMatches.length - 1] : null;
      if (eqM) {
        const rhs = eqM[1].trim().replace(/[.,;?!]+$/, '').trim();
        const ast = parseLatexToAST(rhs);
        const isLog = /\\log|\\ln/.test(rhs);
        // Compute target asymptote
        let targetAsymAxis = isLog ? 'x' : 'y';
        let targetAsymVal = NaN;
        if (isLog) {
          const argM = rhs.match(/(?:\\log(?:\s*_\s*(?:\{[^}]+\}|[0-9a-zA-Z]))?|\\ln)\s*(?:\(([^)]+)\)|\{([^}]+)\}|([+-]?x))/);
          if (argM) {
            const inner = argM[1] || argM[2] || argM[3];
            const innerAst = parseLatexToAST(inner);
            const c0 = evalAST(innerAst, { x: 0 });
            const c1 = evalAST(innerAst, { x: 1 }) - c0;
            if (Math.abs(c1) > 1e-9) targetAsymVal = -c0 / c1;
          }
        } else {
          const vPos = evalAST(ast, { x: 40 });
          const vNeg = evalAST(ast, { x: -40 });
          if (Number.isFinite(vNeg) && Math.abs(vNeg) < 1e4 && (!Number.isFinite(vPos) || Math.abs(vPos) > Math.abs(vNeg) + 5)) targetAsymVal = vNeg;
          else if (Number.isFinite(vPos) && Math.abs(vPos) < 1e4) targetAsymVal = vPos;
        }

        // Parse English word numbers from Perseus graph alt-text: "negative three", "eleven", "two point five", "one half"
        const parseEnWordNum = (raw) => {
          let t = String(raw || '').toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
          if (!t) return NaN;
          let sign = 1;
          if (/^(?:negative|minus)\s+/.test(t)) { sign = -1; t = t.replace(/^(?:negative|minus)\s+/, ''); }
          if (/^[+-]?\d+(?:\.\d+)?$/.test(t)) return sign * Number(t);
          if (t.includes(' point ')) {
            const [ip, dp] = t.split(' point ');
            const iv = parseEnWordNum(ip);
            const mapD = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };
            const dStr = dp.split(' ').map((w) => mapD[w] ?? (/^\d$/.test(w) ? w : '')).join('');
            if (Number.isFinite(iv) && dStr) return sign * Number(`${iv}.${dStr}`);
          }
          const ones = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
            ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
          const tens = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
          if (t in ones) return sign * ones[t];
          if (t in tens) return sign * tens[t];
          const parts = t.split(' ');
          if (parts.length === 2 && parts[0] in tens && parts[1] in ones) return sign * (tens[parts[0]] + ones[parts[1]]);
          if (t === 'one half' || t === 'half') return sign * 0.5;
          if (t === 'one third') return sign * (1 / 3);
          if (t === 'two thirds') return sign * (2 / 3);
          if (t === 'one fourth' || t === 'one quarter') return sign * 0.25;
          if (t === 'three fourths' || t === 'three quarters') return sign * 0.75;
          return NaN;
        };

        const scored = [];
        for (let i = 0; i < choices.length; i++) {
          const ch = choices[i];
          const alt = String(ch.imgAlt || ch.content || '');
          let scoreErr = Infinity;
          let matchedPoints = 0;
          // Strategy 1: Parse points & asymptote from alt-text
          const asymM = alt.match(/asymptote\s+is\s+at\s+(x|y)\s+equals\s+([^.,;]+)/i);
          let asymOk = true;
          if (asymM && Number.isFinite(targetAsymVal)) {
            const ax = asymM[1].toLowerCase();
            const av = parseEnWordNum(asymM[2]);
            if (ax !== targetAsymAxis || !Number.isFinite(av) || Math.abs(av - targetAsymVal) > 0.25) {
              asymOk = false;
            }
          }
          if (asymOk) {
            const pts = [];
            for (const pm of alt.matchAll(/\(([^(),]+),\s*([^(),]+)\)/g)) {
              const px = parseEnWordNum(pm[1]);
              const py = parseEnWordNum(pm[2]);
              if (Number.isFinite(px) && Number.isFinite(py)) pts.push([px, py]);
            }
            if (pts.length >= 2) {
              const errs = pts.map(([px, py]) => {
                const yHat = evalAST(ast, { x: px });
                return Number.isFinite(yHat) ? Math.abs(yHat - py) : Infinity;
              });
              if (errs.every(Number.isFinite)) {
                scoreErr = errs.reduce((a, b) => a + b, 0) / errs.length;
                matchedPoints = pts.length;
              }
            }
          }
          // Strategy 2: Sample vectorGraph curve branches if alt-text lacked points
          if (!Number.isFinite(scoreErr) && ch.vectorGraph && Array.isArray(ch.vectorGraph.branches) && ch.vectorGraph.branches.length > 0) {
            const pts = ch.vectorGraph.branches.flat().filter((p) => Array.isArray(p) && p.length === 2);
            if (pts.length >= 5) {
              const step = Math.max(1, Math.floor(pts.length / 8));
              const errs = [];
              for (let k = 1; k < pts.length - 1; k += step) {
                const [px, py] = pts[k];
                const yHat = evalAST(ast, { x: px });
                if (Number.isFinite(yHat) && Math.abs(yHat) <= 20) errs.push(Math.abs(yHat - py));
              }
              if (errs.length >= 3) {
                scoreErr = errs.reduce((a, b) => a + b, 0) / errs.length;
                matchedPoints = errs.length;
              }
            }
          }
          if (Number.isFinite(scoreErr)) scored.push({ i, err: scoreErr, matchedPoints });
        }
        scored.sort((a, b) => a.err - b.err);
        if (scored.length >= 1 && scored[0].err < 0.2 && (scored.length === 1 || scored[1].err > scored[0].err + 0.3)) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: scored[0].i,
            steps: [
              `Xét hàm số $y = ${rhs}$${Number.isFinite(targetAsymVal) ? ` có tiệm cận $${targetAsymAxis} = ${roundHalfUpNumber(targetAsymVal, 3)}$` : ''}.`,
              `Đối chiếu tiệm cận và các điểm thuộc đồ thị: phương án ${String.fromCharCode(65 + scored[0].i)} khớp chính xác (sai số ${roundHalfUpNumber(scored[0].err, 4)}).`
            ]
          };
        }
      }
    }

    // 6.2 Linear vs Exponential Table/Graph Warmup (`exponential-vs-linear-growth-warmup` — 2 dropdowns + 1 numeric)
    if (slug === 'exponential-vs-linear-growth-warmup' ||
        (/(?:bảng|đồ thị) trên biểu diễn một.*vì mỗi giá trị.*đứng sau/i.test(lc))) {
      // Extract x and y rows from Markdown table OR plotted points from graphieData/graphAlts!
      const lines = norm.split(/\r?\n/).filter((l) => l.includes('|'));
      let yVals = [];
      for (const line of lines) {
        const cells = line.split('|').map((c) => c.trim()).filter(Boolean);
        if (cells.length >= 4 && /^\$?y\$?$/i.test(cells[0])) {
          yVals = cells.slice(1).map((c) => parseNumberLatex(c)).filter(Number.isFinite);
        }
      }
      if (yVals.length < 3) {
        const gdPts =
          (info.graphieData?.closedCircles?.length >= 3 ? info.graphieData.closedCircles : null) ||
          (Array.isArray(info.vectorGraphs) && info.vectorGraphs[0]?.closedCircles?.length >= 3 ? info.vectorGraphs[0].closedCircles : null);
        if (gdPts) {
          const sorted = [...gdPts].filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).sort((a, b) => a.x - b.x);
          if (sorted.length >= 3 && Math.abs((sorted[1].x - sorted[0].x) - (sorted[2].x - sorted[1].x)) < 1e-4) {
            yVals = sorted.map((p) => p.y);
          }
        }
      }
      if (yVals.length < 3 && Array.isArray(info.graphAlts) && info.graphAlts.length > 0) {
        const altPts = [];
        for (const pm of info.graphAlts.join(' ').matchAll(/at\s+([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)/gi)) {
          altPts.push({ x: Number(pm[1]), y: Number(pm[2]) });
        }
        altPts.sort((a, b) => a.x - b.x);
        if (altPts.length >= 3 && Math.abs((altPts[1].x - altPts[0].x) - (altPts[2].x - altPts[1].x)) < 1e-4) {
          yVals = altPts.map((p) => p.y);
        }
      }
      if (yVals.length >= 3) {
        const d1 = yVals[1] - yVals[0], d2 = yVals[2] - yVals[1];
        const isLinear = Math.abs(d1 - d2) < 1e-5;
        const r1 = yVals[0] !== 0 ? yVals[1] / yVals[0] : NaN;
        const r2 = yVals[1] !== 0 ? yVals[2] / yVals[1] : NaN;
        const isExp = !isLinear && Number.isFinite(r1) && Number.isFinite(r2) && Math.abs(r1 - r2) < 1e-4;

        if (isLinear || isExp) {
          const val = isLinear ? Math.abs(d1) : (r1 >= 1 ? r1 : 1 / r1);
          const valStr = formatExactNumberT11(val)?.plainNumeric || String(roundHalfUpNumber(val, 4));
          const dd1Text = isLinear ? 'hàm số bậc nhất' : 'hàm số mũ';
          const dd2Text = isLinear ? 'đơn vị' : 'lần';
          return {
            ok: true,
            action: 'multi_widget',
            inputs: [valStr],
            dropdowns: [
              { dropdownIndex: 0, optionText: dd1Text },
              { dropdownIndex: 1, optionText: dd2Text }
            ],
            steps: [
              `Xét dãy giá trị $y$: ${yVals.join(', ')}.`,
              isLinear
                ? `Hiệu liên tiếp không đổi $\\Delta y = ${d1}$ → đây là **${dd1Text}** (chênh lệch ${valStr} ${dd2Text}).`
                : `Tỉ số liên tiếp không đổi $q = ${r1}$ → đây là **${dd1Text}** (gấp ${valStr} ${dd2Text}).`
            ]
          };
        }
      }
    }

    // 6.3 Inverse Exponential / Logarithm Two-Table & Reflection Problem (`understanding-logs-as-inverse-exponentials`)
    if (slug === 'understanding-logs-as-inverse-exponentials' ||
        /viết lại đẳng thức.*(?:lôgarit|logarit|lũy thừa)/i.test(lc) ||
        (/bảng\s*i.*b\^x.*bảng\s*ii.*\\log_\{?b\}?/i.test(norm.replace(/\s+/g, ' '))) ||
        ((widgetType === 'grapher' || info.grapher?.widgetKind === 'interactive-graph') && /\\log_\{?b\}?|b\^/i.test(norm))) {
      // Parse Bảng I (x -> b^x) and Bảng II (x -> log_b x) with input-number placeholders in order
      const lines = norm.split(/\r?\n/);
      const tables = [];
      let curRows = [];
      for (const line of lines) {
        if (line.includes('|') && !/^\|\|/.test(line.trim()) && !/^[\s|:-]+$/.test(line)) {
          curRows.push(line.split('|').map((c) => c.trim()));
        } else if (curRows.length >= 2) {
          tables.push(curRows);
          curRows = [];
        }
      }
      if (curRows.length >= 2) tables.push(curRows);

      if (tables.length >= 2) {
        // Estimate base b from any complete pair in Table 1 (b^x = y => b = y^(1/x)) or Table 2 (log_b(x) = y => b = x^(1/y))
        let baseB = NaN;
        const t1x = tables[0][0].slice(1), t1y = tables[0][1].slice(1);
        const t2x = tables[1][0].slice(1), t2y = tables[1][1].slice(1);
        const pairs1 = [], pairs2 = [];
        for (let i = 0; i < Math.min(t1x.length, t1y.length); i++) {
          const xv = /\[\[☃/.test(t1x[i]) ? null : parseNumberLatex(t1x[i]);
          const yv = /\[\[☃/.test(t1y[i]) ? null : parseNumberLatex(t1y[i]);
          pairs1.push({ x: xv, y: yv, rawX: t1x[i], rawY: t1y[i] });
          if (!Number.isFinite(baseB) && Number.isFinite(xv) && Math.abs(xv) > 1e-6 && Number.isFinite(yv) && yv > 0) {
            baseB = Math.pow(yv, 1 / xv);
          }
        }
        for (let i = 0; i < Math.min(t2x.length, t2y.length); i++) {
          const xv = /\[\[☃/.test(t2x[i]) ? null : parseNumberLatex(t2x[i]);
          const yv = /\[\[☃/.test(t2y[i]) ? null : parseNumberLatex(t2y[i]);
          pairs2.push({ x: xv, y: yv, rawX: t2x[i], rawY: t2y[i] });
          if (!Number.isFinite(baseB) && Number.isFinite(xv) && xv > 0 && Number.isFinite(yv) && Math.abs(yv) > 1e-6) {
            baseB = Math.pow(xv, 1 / yv);
          }
        }
        // Snap baseB to nearby clean integer (e.g. 9.998 -> 10, 2.001 -> 2, e -> Math.E)
        if (Number.isFinite(baseB)) {
          if (Math.abs(baseB - Math.round(baseB)) < 0.05) baseB = Math.round(baseB);
          else if (Math.abs(baseB - Math.E) < 0.03) baseB = Math.E;

          const orderedOutputs = [];
          const steps = [`Từ bảng đối xứng $f(x) = b^x$ và $g(x) = \\log_b x$, xác định được cơ số $b \\approx ${roundHalfUpNumber(baseB, 3)}$.`];
          const fmtExpVal = (ans) => (Math.abs(ans - Math.round(ans)) < 0.03 ? String(Math.round(ans)) : roundHalfUpNumber(ans, 3));
          const fmtLogVal = (ans) => (Math.abs(ans - Math.round(ans)) < 0.005 ? String(Math.round(ans)) : roundHalfUpNumber(ans, 3));
          // Emit in exact DOM/Markdown row order: Table I x-row -> Table I y-row -> Table II x-row -> Table II y-row!
          for (const p of pairs1) {
            if (/\[\[☃/.test(p.rawX) && Number.isFinite(p.y)) {
              const mirror = pairs2.find((q) => q.x !== null && q.y !== null && Math.abs(q.x - p.y) < 0.03);
              const ans = mirror ? mirror.y : Math.log(p.y) / Math.log(baseB);
              const clean = fmtLogVal(ans);
              orderedOutputs.push(clean);
              steps.push(`Bảng I: $b^x = ${p.y} \\implies x = ${clean}$.`);
            }
          }
          for (const p of pairs1) {
            if (/\[\[☃/.test(p.rawY) && Number.isFinite(p.x)) {
              const mirror = pairs2.find((q) => q.y !== null && q.x !== null && Math.abs(q.y - p.x) < 0.005);
              const ans = mirror ? mirror.x : Math.pow(baseB, p.x);
              const clean = fmtExpVal(ans);
              orderedOutputs.push(clean);
              steps.push(`Bảng I: $f(${p.x}) = b^{${p.x}} = ${clean}$.`);
            }
          }
          for (const p of pairs2) {
            if (/\[\[☃/.test(p.rawX) && Number.isFinite(p.y)) {
              const mirror = pairs1.find((q) => q.x !== null && q.y !== null && Math.abs(q.x - p.y) < 0.005);
              const ans = mirror ? mirror.y : Math.pow(baseB, p.y);
              const clean = fmtExpVal(ans);
              orderedOutputs.push(clean);
              steps.push(`Bảng II: $\\log_b(x) = ${p.y} \\implies x = b^{${p.y}} = ${clean}$.`);
            }
          }
          for (const p of pairs2) {
            if (/\[\[☃/.test(p.rawY) && Number.isFinite(p.x)) {
              const mirror = pairs1.find((q) => q.y !== null && q.x !== null && Math.abs(q.y - p.x) < 0.03);
              const ans = mirror ? mirror.x : Math.log(p.x) / Math.log(baseB);
              const clean = fmtLogVal(ans);
              orderedOutputs.push(clean);
              steps.push(`Bảng II: $g(${p.x}) = \\log_b(${p.x}) = ${clean}$.`);
            }
          }
          if (orderedOutputs.length > 0) {
            return orderedOutputs.length === 1
              ? { ok: true, action: 'input', latex: orderedOutputs[0], plainNumeric: orderedOutputs[0], keystrokes: buildKeystrokes(orderedOutputs[0]), steps }
              : { ok: true, action: 'multi_widget', inputs: orderedOutputs, steps };
          }
        }
      }

      // 6.3b Rewrite Exponential <-> Logarithmic Equation (`Viết lại đẳng thức sau dưới dạng lôgarit / lũy thừa`)
      if (/viết lại đẳng thức.*(?:lôgarit|logarit|lũy thừa)/i.test(lc)) {
        const stripWrap = (raw) => {
          let s = String(raw || '').replace(/\$/g, '').trim();
          for (let k = 0; k < 5; k++) {
            const nxt = s.replace(/^\{\s*([\s\S]*)\s*\}$/, '$1').replace(/^\(\s*([\s\S]*)\s*\)$/, '$1').trim();
            if (nxt === s) break;
            s = nxt;
          }
          return s.replace(/\\(?:d|t)frac/g, '\\frac').replace(/\\\s+/g, '').replace(/\s+/g, '');
        };
        const results = [];
        const steps = [];
        const sections = rawContent.split(/(?=\*?\*?Viết lại đẳng thức)/i).filter((s) => /viết lại đẳng thức/i.test(s));
        for (const sec of sections) {
          const sn = normT11Latex(sec);
          const eqBlock = extractMathBlocks(sn).find((b) => b.includes('='));
          if (!eqBlock) continue;
          const eqPos = eqBlock.indexOf('=');
          const lhs = eqBlock.slice(0, eqPos).trim();
          const rhs = eqBlock.slice(eqPos + 1).trim();
          if (/dạng\s*(?:lôgarit|logarit)/i.test(sn)) {
            const powSide = lhs.includes('^') ? lhs : (rhs.includes('^') ? rhs : '');
            const valSide = lhs.includes('^') ? rhs : lhs;
            if (powSide) {
              const cPos = powSide.indexOf('^');
              const base = stripWrap(powSide.slice(0, cPos));
              const expGrp = readBraced(powSide, cPos + 1);
              const exp = stripWrap(expGrp.content);
              const val = stripWrap(valSide);
              if (base && exp && val) {
                const eqLatex = `\\log_{${base}}(${val})=${exp}`;
                results.push({ latex: eqLatex, keystrokes: buildKeystrokes(eqLatex) });
                steps.push(`Đổi đẳng thức mũ $${base}^{${exp}} = ${val}$ sang dạng lôgarit: $${eqLatex}$.`);
              }
            }
          } else if (/dạng\s*lũy\s*thừa/i.test(sn)) {
            const logSide = /\\log|\\ln/.test(lhs) ? lhs : (/\\log|\\ln/.test(rhs) ? rhs : '');
            const expSide = /\\log|\\ln/.test(lhs) ? rhs : lhs;
            const logM = logSide.match(/\\(log|ln)\s*/);
            if (logM) {
              let cursor = logM.index + logM[0].length;
              let base = logM[1] === 'ln' ? 'e' : '10';
              if (logSide[cursor] === '_') {
                const bg = readBraced(logSide, cursor + 1);
                base = stripWrap(bg.content);
                cursor = bg.next;
              }
              while (cursor < logSide.length && /\s/.test(logSide[cursor])) cursor++;
              let rawArg = '';
              if (logSide[cursor] === '(') {
                let d = 0, j = cursor;
                for (; j < logSide.length; j++) {
                  if (logSide[j] === '(') d++;
                  else if (logSide[j] === ')') { d--; if (d === 0) break; }
                }
                rawArg = logSide.slice(cursor + 1, j);
              } else {
                rawArg = readBraced(logSide, cursor).content;
              }
              const val = stripWrap(rawArg);
              const exp = stripWrap(expSide);
              if (base && exp && val) {
                const eqLatex = `${base}^{${exp}}=${val}`;
                results.push({ latex: eqLatex, keystrokes: buildKeystrokes(eqLatex) });
                steps.push(`Đổi đẳng thức lôgarit $\\log_{${base}}(${val}) = ${exp}$ sang dạng lũy thừa: $${eqLatex}$.`);
              }
            }
          }
        }
        if (results.length >= 2) {
          return {
            ok: true,
            action: 'multi_widget',
            inputs: results.map((r) => r.latex),
            expressions: results,
            steps
          };
        } else if (results.length === 1) {
          return {
            ok: true,
            action: 'expression',
            latex: results[0].latex,
            keystrokes: results[0].keystrokes,
            steps
          };
        }
      }

      // 6.3c Inverse Graph Point Reflection (`interactive-graph` point plotting: 3-5 points on y=b^x <-> y=log_b(x))
      if ((widgetType === 'grapher' || info.grapher?.widgetKind === 'interactive-graph') &&
          /\d+\s*điểm|điểm.*đồ thị/i.test(lc) && /\\log_\{?b\}?|b\^/i.test(norm)) {
        const gdInv =
          (info.graphieData?.isVectorGraph ? info.graphieData : null) ||
          info.vectorGraph ||
          (Array.isArray(info.vectorGraphs) && info.vectorGraphs[0]) ||
          null;
        const pts = gdInv?.closedCircles || [];
        if (pts.length >= 2) {
          const reflected = pts.map((p) => [p.y, p.x]);
          return {
            ok: true,
            action: 'grapher',
            plotType: 'point',
            coords: reflected,
            steps: [
              `Đồ thị $y = \\log_b x$ đối xứng với đồ thị $y = b^x$ qua đường phân giác $y = x$, nên mỗi điểm $(x; y)$ biến thành $(y; x)$.`,
              `Các điểm đã cho: ${pts.map((p) => `(${p.x}; ${p.y})`).join(', ')} → chấm ${reflected.length} điểm đối xứng: ${reflected.map((p) => `(${p[0]}; ${p[1]})`).join(', ')}.`
            ]
          };
        }
      }
    }

    // Approximate model from a vertical table, including quiz prompts without an exercise slug.
    if (/hàm số nào biểu diễn đúng nhất mối quan hệ/i.test(lc) && choices.length >= 2 && /\|/.test(norm)) {
      const pairs = [];
      for (const m of norm.matchAll(/\$([^$]+)\$\s*\|\s*\$([^$]+)\$/g)) {
        const clean = (s) => s.replace(/\{\s*\}/g, '').replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1');
        const x = evalExprT11(clean(m[1]), {}), y = evalExprT11(clean(m[2]), {});
        if (Number.isFinite(x) && Number.isFinite(y) && !pairs.some((p) => p[0] === x)) pairs.push([x, y]);
      }
      if (pairs.length >= 3) {
        const scored = [];
        for (let i = 0; i < choices.length; i++) {
          const ct = normT11Latex(choices[i].content || choices[i].text || '');
          const equation = ct.match(/(?:y|([a-zA-Z])\s*\(\s*([a-zA-Z])\s*\))\s*=\s*([^$\n]+)/);
          if (!equation) continue;
          const vName = equation[2] || 'x';
          const ast = parseLatexToAST(equation[3].replace(/[.,;]+$/, '').trim());
          const errors = pairs.map(([x, y]) => Math.abs(evalAST(ast, { [vName]: x, x, t: x, n: x }) - y) / Math.max(1, Math.abs(y)));
          if (errors.every(Number.isFinite)) scored.push({ i, error: errors.reduce((a, b) => a + b, 0) / errors.length });
        }
        scored.sort((a, b) => a.error - b.error);
        if (scored.length >= 2 && scored[0].error < 0.05 && scored[1].error - scored[0].error > 0.02) {
          return { ok: true, action: 'radio', choiceIndex: scored[0].i,
            steps: [`Thay ${pairs.length} cặp số liệu vào từng hàm số; so sánh sai số tương đối, cho phép số liệu được làm tròn.`,
              `Phương án ${String.fromCharCode(65 + scored[0].i)} có sai số tương đối trung bình ${roundHalfUpNumber(scored[0].error * 100, 3)}%.`] };
        }
        // Word choices: "Hàm số bậc nhất" vs "Hàm số mũ" — compare OLS linear vs log-linear exponential regression!
        const linIdx = choices.findIndex((c) => /bậc nhất|tuyến tính|linear/i.test(String(c.content || c.text || '')));
        const expIdx = choices.findIndex((c) => /hàm số mũ|mũ|exponential/i.test(String(c.content || c.text || '')));
        if (linIdx !== -1 && expIdx !== -1 && linIdx !== expIdx && pairs.length >= 3) {
          const n = pairs.length;
          const mx = pairs.reduce((s, p) => s + p[0], 0) / n;
          const my = pairs.reduce((s, p) => s + p[1], 0) / n;
          const sxx = pairs.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
          if (sxx > 1e-12) {
            const bLin = pairs.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx;
            const aLin = my - bLin * mx;
            const errLin = pairs.reduce((s, [x, y]) => s + Math.abs(aLin + bLin * x - y) / Math.max(1, Math.abs(y)), 0) / n;
            let errExp = Infinity;
            if (pairs.every(([, y]) => y > 0)) {
              const lys = pairs.map(([, y]) => Math.log(y));
              const mly = lys.reduce((s, v) => s + v, 0) / n;
              const bExp = pairs.reduce((s, p, idx) => s + (p[0] - mx) * (lys[idx] - mly), 0) / sxx;
              const aExp = Math.exp(mly - bExp * mx);
              errExp = pairs.reduce((s, [x, y]) => s + Math.abs(aExp * Math.exp(bExp * x) - y) / Math.max(1, Math.abs(y)), 0) / n;
            }
            if (Number.isFinite(errLin) && (errLin < 0.05 || errExp < 0.05)) {
              const pickLin = errLin < errExp;
              if (Math.min(errLin, errExp) < Math.max(errLin, errExp) * 0.6) {
                return {
                  ok: true,
                  action: 'radio',
                  choiceIndex: pickLin ? linIdx : expIdx,
                  steps: [
                    `Kiểm định hồi quy ${n} cặp số liệu trong bảng: sai số mô hình bậc nhất = ${roundHalfUpNumber(errLin * 100, 2)}%, mô hình hàm mũ = ${Number.isFinite(errExp) ? roundHalfUpNumber(errExp * 100, 2) + '%' : '∞'}.`,
                    `Kết luận chọn: **${choices[pickLin ? linIdx : expIdx].content}**.`
                  ]
                };
              }
            }
          }
        }
      }
    }

    // 6.4 Linear vs Exponential Word Models (`understanding-linear-and-exponential-models`)
    if (slug === 'understanding-linear-and-exponential-models' ||
        (/(?:đồ thị|hàm số) nào(?: dưới đây)? biểu diễn đúng nhất|mô hình tuyến tính|hàm số mũ hay hàm số bậc nhất/i.test(lc))) {
      if (choices.length >= 2) {
        const isExp = /%|phần trăm|gấp đôi|gấp\s*\$?\d+(?:[.,]\d+)?\$?\s*lần|gấp\s*(?:ba|tư|năm)\b|giảm một nửa|nhân với|tỉ lệ/i.test(lc);
        const isDec = /giảm|mất đi|hao hụt|khấu hao|bán đi|rút ra|ít hơn|decreas/i.test(lc) && !/tăng|nhiều hơn|lãi|thêm|increas/i.test(lc);
        const isInc = !isDec;

        // Check exact VectorGraph `curveShape` FIRST (works even when KAV Vietnamese alt-text is blank!), then alt/text fallback!
        let idx = -1;
        for (let i = 0; i < choices.length; i++) {
          const cs = choices[i].vectorGraph?.curveShape || '';
          if (cs) {
            if (isExp && isInc && cs === 'exp_growth') { idx = i; break; }
            if (isExp && isDec && cs === 'exp_decay') { idx = i; break; }
            if (!isExp && isInc && cs === 'linear_inc') { idx = i; break; }
            if (!isExp && isDec && cs === 'linear_dec') { idx = i; break; }
          }
        }
        if (idx === -1) {
          for (let i = 0; i < choices.length; i++) {
            const ct = String(choices[i].content || choices[i].text || '').toLowerCase();
            if (isExp) {
              if ((isInc && /curves?\s+more\s+steeply|cong.*dốc hơn/i.test(ct)) ||
                  (isDec && /curves?\s+less\s+steeply|approaches|cong.*giảm/i.test(ct)) ||
                  /hàm số mũ/i.test(ct)) { idx = i; break; }
            } else {
              if ((isInc && /constant.*positive\s+slope|đường thẳng.*tăng/i.test(ct)) ||
                  (isDec && /constant.*negative\s+slope|đường thẳng.*giảm/i.test(ct)) ||
                  /bậc nhất|tuyến tính/i.test(ct)) { idx = i; break; }
            }
          }
        }
        if (idx !== -1) {
          return {
            ok: true, action: 'radio', choiceIndex: idx,
            steps: [
              isExp
                ? `Giá trị thay đổi theo tỉ lệ phần trăm/nhân không đổi mỗi chu kỳ → mô hình **hàm số mũ** (${isInc ? 'tăng nhanh dần' : 'giảm dần'}).`
                : `Giá trị thay đổi một lượng cộng/trừ không đổi mỗi chu kỳ → mô hình **hàm số bậc nhất** (đường thẳng).`,
              `Chọn đáp án ${String.fromCharCode(65 + idx)}.`
            ]
          };
        }
      }
    }

    // 6.5 Exponential Expression & Numeric Word Problems (`exponential-expressions-word-problems-algebraic`, `exponential-model-word-problems`)
    if (slug === 'exponential-expressions-word-problems-algebraic' || slug === 'exponential-model-word-problems' ||
        (/viết hàm số\s*\$?[a-zA-Z]\([a-zA-Z]\)\$?/i.test(lc) && /%|phần trăm|gấp|lần|giảm|lãi/i.test(lc)) ||
        (/ban đầu|khởi điểm/i.test(lc) && /gấp đôi|gấp ba|một nửa|%|phần trăm/i.test(lc) && /sau\s*\$?\d+/i.test(lc))) {
      const fnM = norm.match(/([a-zA-Z])\s*\(\s*([a-zA-Z])\s*\)\s*=/);
      const varName = fnM ? fnM[2] : 't';
      // Extract initial amount P0 (handle spaces inside thousands like $30~000$ and NEVER grab calendar years like "Vào năm $1950$"!)
      const cleanedNums = norm.replace(/(\d)\s+(\d{3})\b/g, '$1$2');
      const cleanedNoYears = cleanedNums
        .replace(/(?:vào|từ|trong|kể từ|tính từ|sau|đến|trước)\s+năm\s+\$?\d{4}\$?/gi, '')
        .replace(/\bnăm\s+\$?(?:1[5-9]\d{2}|20\d{2})\$?/gi, '');
      const allMoneyOrInit = Array.from(cleanedNoYears.matchAll(/\$(\d+(?:[.,]\d+)?)\$/g)).map((m) => Number(m[1].replace(',', '.')));
      const pctM = cleanedNums.match(/\$?(\d+(?:[.,]\d+)?)\s*\\%/);
      if (allMoneyOrInit.length >= 1) {
        const P0 = allMoneyOrInit[0];
        let base = NaN;
        if (pctM) {
          const p = Number(pctM[1].replace(',', '.'));
          const isDecrease = /giảm|mất|khấu hao|ít hơn|phân rã|suy giảm/i.test(lc) && !/phạt|lãi|tăng|thêm/i.test(lc);
          base = isDecrease ? (1 - p / 100) : (1 + p / 100);
        } else if (/gấp đôi|gấp 2/i.test(lc)) base = 2;
        else if (/gấp ba|gấp 3/i.test(lc)) base = 3;
        else if (/một nửa|giảm một nửa/i.test(lc)) base = 0.5;
        else if (allMoneyOrInit.length >= 2) base = allMoneyOrInit[1];

        if (Number.isFinite(P0) && Number.isFinite(base)) {
          const baseStr = roundHalfUpNumber(base, 6);
          const periodM = cleanedNums.match(/(?:sau mỗi|cứ mỗi|chu kỳ bán rã(?: là)?)\s*\$?(\d+(?:[.,]\d+)?)\$?\s*(?:năm|tháng|tuần|ngày|giờ|phút|giây)/i);
          const periodT = periodM ? Number(periodM[1].replace(',', '.')) : 1;

          // Numeric evaluation variant: "Hỏi sau $t$ giờ/năm có bao nhiêu...?"
          const askTimeM = cleanedNums.match(/(?:hỏi\s+)?sau\s+(?!mỗi\b)\$?(\d+(?:[.,]\d+)?)\$?\s*(?:năm|tháng|tuần|ngày|giờ|phút|giây)/i);
          if (askTimeM && (widgetType === 'numeric' || widgetType === 'radio' || /bao nhiêu|bằng bao nhiêu|how many/i.test(lc))) {
            const tVal = Number(askTimeM[1].replace(',', '.'));
            if (Number.isFinite(tVal) && Number.isFinite(periodT) && periodT > 0) {
              const ans = P0 * Math.pow(base, tVal / periodT);
              return buildAnswerPlan(ans, {
                widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
                steps: [
                  `Mô hình hàm mũ: $P(t) = ${P0} \\cdot (${baseStr})^{${periodT > 1 ? `t/${periodT}` : 't'}}$.`,
                  `Thay $t = ${tVal}$: $P(${tVal}) = ${P0} \\cdot (${baseStr})^{${roundHalfUpNumber(tVal / periodT, 4)}} = ${roundHalfUpNumber(ans, 4)}$.`
                ]
              });
            }
          }

          const expStr = (Number.isFinite(periodT) && periodT > 1) ? `\\frac{${varName}}{${periodT}}` : varName;
          const latex = `${P0}\\cdot(${baseStr})^{${expStr}}`;
          return {
            ok: true,
            action: 'input',
            latex,
            plainNumeric: '',
            keystrokes: buildKeystrokes(latex),
            steps: [
              `Giá trị ban đầu $P_0 = ${P0}$, hệ số thay đổi $b = ${baseStr}$${periodT > 1 ? ` sau mỗi chu kỳ $T = ${periodT}$` : ' mỗi chu kỳ'}.`,
              `Hàm số mũ biểu diễn theo $${varName}$: $${latex}$.`
            ]
          };
        }
      }
    }

    // 6.6 Solving Exponential Equations (4 exercises: basic, advanced, base 10/e [2 widgets], base 2/other)
    if (slug === 'solve-exponential-equations-using-properties-of-exponents--basic-' ||
        slug === 'solve-exponential-equations-using-properties-of-exponents-advanced' ||
        slug === 'using-logarithms-to-solve-exponential-equations' ||
        slug === 'solve-exponential-equations-using-logarithms-base-2' ||
        (/giải phương trình|cho phương trình/i.test(lc) && /\^/.test(norm) && !/\\(?:sin|cos|tan)/.test(norm))) {
      // Find equation LHS = RHS containing ^
      const blocks = extractMathBlocks(norm);
      const eqBlock = blocks.find((b) => b.includes('=') && b.includes('^') && !/^[a-zA-Z]\s*=$/.test(b.trim()));
      if (eqBlock) {
        const [lhsRaw, rhsRaw] = eqBlock.split('=').map((p) => p.trim());
        const eqNoCmds = eqBlock.replace(/\\[a-zA-Z]+/g, ' ');
        const varM = eqNoCmds.match(/\^[^=]*?([a-df-zA-Z])/) || eqNoCmds.match(/(?:^|[^a-zA-Z])([a-df-zA-Z])(?![a-zA-Z])/) || norm.match(/(?:tìm|giải tìm)\s*\$?([a-df-z])\$?/i);
        const vName = varM ? varM[1] : 'x';
        const lhsAst = parseLatexToAST(lhsRaw);
        const rhsAst = parseLatexToAST(rhsRaw);

        // Solve f(v) = ln(|LHS(v)|) - ln(|RHS(v)|) = 0
        // If LHS and RHS have same sign, sign(LHS) == sign(RHS), ln(LHS/RHS) is EXACTLY linear for all a*b^(px+q) = c*d^(rx+s)!
        const g = (val) => {
          const L = evalAST(lhsAst, { [vName]: val });
          const R = evalAST(rhsAst, { [vName]: val });
          if (!Number.isFinite(L) || !Number.isFinite(R) || L * R <= 0) return NaN;
          return Math.log(Math.abs(L)) - Math.log(Math.abs(R));
        };
        const g0 = g(0), g1 = g(1), g2 = g(2);
        let rootVal = NaN;
        if (Number.isFinite(g0) && Number.isFinite(g1) && Number.isFinite(g2)) {
          const slope1 = g1 - g0, slope2 = g2 - g1;
          if (Math.abs(slope1 - slope2) < 1e-7 * Math.max(1, Math.abs(slope1)) && Math.abs(slope1) > 1e-12) {
            rootVal = -g0 / slope1;
          }
        }
        // Fallback numerical root search if non-linear
        if (!Number.isFinite(rootVal)) {
          const h = (val) => evalAST(lhsAst, { [vName]: val }) - evalAST(rhsAst, { [vName]: val });
          for (let x = -20; x < 20; x += 0.25) {
            const y1 = h(x), y2 = h(x + 0.25);
            if (Number.isFinite(y1) && Math.abs(y1) < 1e-9) { rootVal = x; break; }
            if (Number.isFinite(y1) && Number.isFinite(y2) && y1 * y2 < 0) {
              let lo = x, hi = x + 0.25;
              for (let k = 0; k < 50; k++) {
                const mid = (lo + hi) / 2;
                if (h(lo) * h(mid) <= 0) hi = mid; else lo = mid;
              }
              rootVal = (lo + hi) / 2;
              break;
            }
          }
        }

        if (Number.isFinite(rootVal)) {
          // Check if question asks for exact logarithm expression (1 expression OR 2 widgets: expression + rounded numeric!)
          const wantsExactLog = /biểu diễn đáp án dưới dạng lôgarit|dưới dạng lôgarit|as a logarithm/i.test(lc);
          const hasExprAndNum = wantsExactLog &&
            (/\[\[☃\s*expression/.test(rawContent) && /\[\[☃\s*(?:input-number|numeric-input)/.test(rawContent));
          const isSingleExactLogExpr = wantsExactLog && !hasExprAndNum && (widgetType === 'expression' || /\[\[☃\s*expression/.test(rawContent));
          if (hasExprAndNum || isSingleExactLogExpr) {
            // Exact symbolic form for A * b^(p*t + q) = C -> t = (log_b(C/A) - q) / p
            const useLn = /cơ số\s*\$?e\$?|lôgarit tự nhiên/i.test(lc) || /\be\^/.test(eqBlock);
            const useLog10 = /cơ số\s*\$?10\$?/i.test(lc) || /\b10\^/.test(eqBlock);
            const baseVal = useLn ? Math.E : (useLog10 ? 10 : 2);
            const logName = useLn ? '\\ln' : (useLog10 ? '\\log' : '\\log_{2}');
            // Extract exact linear exponent p*t + q and ratio C/A
            let exactLatex = '';
            const formM = norm.match(/([+-]?\d+(?:\.\d+)?)?\s*(?:\\cdot|\*)?\s*(e|10|\d+)\^\{?([^}=]+)\}?\s*=\s*([+-]?\d+(?:\.\d+)?)/);
            if (formM) {
              const A = formM[1] ? Number(formM[1]) : 1;
              const C = Number(formM[4]);
              const expAst = parseLatexToAST(formM[3]);
              const qVal = evalAST(expAst, { [vName]: 0 });
              const pVal = evalAST(expAst, { [vName]: 1 }) - qVal;
              const ratioF = floatToFracT11(C / A, 1000, 1e-7);
              const pF = floatToFracT11(pVal, 100, 1e-7);
              const qF = floatToFracT11(qVal, 100, 1e-7);
              if (ratioF && pF && qF && !pF.isZero()) {
                const logTerm = `${logName}(${ratioF.toLatex()})`;
                const numExpr = qF.isZero() ? logTerm : (qF.isNegative() ? `${logTerm}+${qF.neg().toLatex()}` : `${logTerm}-${qF.toLatex()}`);
                exactLatex = (pF.d === 1n && pF.n === 1n) ? numExpr : `\\frac{${numExpr}}{${pF.toLatex()}}`;
              }
            }
            if (!exactLatex) {
              // Fallback clean log form from rootVal
              exactLatex = `${logName}(${roundHalfUpNumber(Math.pow(baseVal, rootVal), 4)})`;
            }
            if (isSingleExactLogExpr) {
              return {
                ok: true,
                action: 'input',
                latex: exactLatex,
                plainNumeric: '',
                keystrokes: buildKeystrokes(exactLatex),
                steps: [
                  `Từ phương trình $${eqBlock}$, chia hai vế rồi lấy ${useLn ? 'lôgarit tự nhiên $\\ln$' : 'lôgarit'} hai vế:`,
                  `Nghiệm chính xác: $${vName} = ${exactLatex}$.`
                ]
              };
            }
            const decAns = roundHalfUpNumber(rootVal, roundDec ?? 3);
            return {
              ok: true,
              action: 'multi_widget',
              inputs: [exactLatex, decAns],
              expressions: [{ latex: exactLatex, keystrokes: buildKeystrokes(exactLatex) }],
              steps: [
                `Từ phương trình $${eqBlock}$, chia hai vế rồi lấy ${useLn ? 'lôgarit tự nhiên $\\ln$' : 'lôgarit'} hai vế:`,
                `Nghiệm chính xác: $${vName} = ${exactLatex}$.`,
                `Giá trị gần đúng (làm tròn ${roundDec ?? 3} chữ số): $${vName} \\approx ${decAns}$.`
              ]
            };
          }

          return buildAnswerPlan(rootVal, {
            widgetType, choices, roundingDecimals: roundDec,
            steps: [
              `Giải phương trình mũ $${eqBlock}$ bằng cách đưa về cùng cơ số hoặc lấy lôgarit hai vế.`,
              `Tìm được $${vName} = ${roundDec !== null ? roundHalfUpNumber(rootVal, roundDec) : (formatExactNumberT11(rootVal)?.plainNumeric || roundHalfUpNumber(rootVal, 4))}$.`
            ]
          });
        }
      }
    }

    // 6.6b Logarithmic equations (`\log_b(px + q) = c` or `\ln(px + q) = c`)
    if (/giải phương trình|cho phương trình|tìm\s*\$?[xt]\$?/i.test(lc) && /\\(?:log|ln)/.test(norm) && norm.includes('=')) {
      const logEqM = norm.match(/\\(log(?:_\{?([^}\s(]+)\}?)?|ln)\s*\(([^)]+)\)\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/);
      if (logEqM) {
        const isLn = logEqM[1] === 'ln';
        const base = isLn ? Math.E : (logEqM[2] ? evalExprT11(logEqM[2], {}) : 10);
        const argStr = logEqM[3];
        const rhsC = evalExprT11(logEqM[4], {});
        const varM = argStr.match(/([xtnyz])/);
        const vName = varM ? varM[1] : 'x';
        const argAst = parseLatexToAST(argStr);
        const v0 = evalAST(argAst, { [vName]: 0 }), v1 = evalAST(argAst, { [vName]: 1 });
        if (Number.isFinite(base) && Number.isFinite(rhsC) && Number.isFinite(v0) && Number.isFinite(v1) && Math.abs(v1 - v0) > 1e-9) {
          const targetArg = Math.pow(base, rhsC);
          const xSol = (targetArg - v0) / (v1 - v0);
          return buildAnswerPlan(xSol, {
            widgetType, choices, roundingDecimals: roundDec,
            steps: [
              `Từ phương trình lôgarit suy ra $${argStr} = ${isLn ? 'e' : roundHalfUpNumber(base, 4)}^{${logEqM[4]}} = ${roundHalfUpNumber(targetArg, 4)}$.`,
              `Giải phương trình tuyến tính thu được $${vName} = ${formatExactNumberT11(xSol)?.plainNumeric || roundHalfUpNumber(xSol, 4)}$.`
            ]
          });
        }
      }
    }

    // Rewrite a coefficient times a power using the AST, including roots of products.
    const monomialForm = norm.match(/dạng\s*\$?k\s*\\cdot\s*([a-z])\^\{?n\}?/i);
    if (monomialForm) {
      const variable = monomialForm[1];
      const expr = extractMathBlocks(norm).filter((b) => b.includes(variable) && !/k\s*\\cdot/.test(b)).pop()?.replace(/=\s*$/, '').trim();
      const asMonomial = (node) => {
        if (!node) return null;
        const constant = evalAST(node, {});
        if (Number.isFinite(constant)) return { c: constant, n: 0 };
        if (node.op === 'var' && node.v === variable) return { c: 1, n: 1 };
        if (node.op === 'neg') { const a = asMonomial(node.a); return a && { c: -a.c, n: a.n }; }
        if (node.op === '*' || node.op === '/') {
          const a = asMonomial(node.l), b = asMonomial(node.r);
          if (!a || !b || (node.op === '/' && !b.c)) return null;
          return { c: node.op === '*' ? a.c * b.c : a.c / b.c, n: node.op === '*' ? a.n + b.n : a.n - b.n };
        }
        if (node.op === '^' || node.op === 'nroot' || (node.op === 'fn' && node.fn === 'sqrt')) {
          const a = asMonomial(node.op === '^' ? node.l : node.a);
          const power = node.op === '^' ? evalAST(node.r, {}) : node.op === 'nroot' ? 1 / evalAST(node.n, {}) : 0.5;
          return a && Number.isFinite(power) ? { c: Math.pow(a.c, power), n: a.n * power } : null;
        }
        return null;
      };
      const mono = expr && asMonomial(parseLatexToAST(expr));
      if (mono && Number.isFinite(mono.c) && Number.isFinite(mono.n)) {
        const coef = formatExactNumberT11(mono.c)?.latex;
        const exponent = floatToFracT11(mono.n)?.toLatex();
        if (coef && exponent) {
          const latex = `${coef}\\cdot ${variable}^{${exponent}}`;
          return { ok: true, action: 'input', latex, plainNumeric: '', keystrokes: buildKeystrokes(latex),
            steps: [`Đổi căn bậc $m$ thành lũy thừa mũ $1/m$, nhân/chia thì cộng/trừ số mũ.`, `$${expr} = ${latex}$.`] };
        }
      }
    }

    // 6.7 Rewrite as single power `v^n` (`exponent_rules`, `exponents_4`, `rational-exp-prop-challenge`)
    if (slug === 'exponent_rules' || slug === 'exponents_4' || slug === 'rational-exp-prop-challenge' ||
        /viết lại biểu thức.*dưới dạng\s*\$?[a-z0-9]\^n\$?|ở dạng\s*\$?[a-z0-9]\^n\$?/i.test(lc)) {
      const formM = norm.match(/(?:ở|dưới|theo)\s*dạng\s*\$?([a-zA-Z0-9]+)\^\{?n\}?\$?/i);
      const blocks = extractMathBlocks(norm);
      const targetBlock = blocks.find((b) => b.includes('=') && (b.includes('^') || b.includes('\\sqrt') || b.includes('\\frac'))) ||
        blocks.find((b) => b.includes('^') || b.includes('\\sqrt'));
      if (formM && targetBlock) {
        const baseTok = formM[1];
        const expr = targetBlock.replace(/=\s*$/, '').trim();
        const ast = parseLatexToAST(expr);
        const isVarBase = /^[a-zA-Z]$/.test(baseTok);
        let expVal = NaN;
        if (isVarBase) {
          const v1 = evalAST(ast, { [baseTok]: 2.718281828 });
          const v2 = evalAST(ast, { [baseTok]: 5.31 });
          if (Number.isFinite(v1) && v1 > 0 && Number.isFinite(v2) && v2 > 0) {
            const e1 = Math.log(v1) / Math.log(2.718281828);
            const e2 = Math.log(v2) / Math.log(5.31);
            if (Math.abs(e1 - e2) < 1e-6) expVal = (e1 + e2) / 2;
          }
        } else {
          const bNum = Number(baseTok);
          const v = evalAST(ast, {});
          if (Number.isFinite(v) && v > 0 && bNum > 0 && bNum !== 1) {
            expVal = Math.log(v) / Math.log(bNum);
          }
        }
        if (Number.isFinite(expVal)) {
          const fr = floatToFracT11(expVal, 1000, 1e-7);
          const expLatex = fr ? fr.toLatex() : roundHalfUpNumber(expVal, 4);
          const latex = `${baseTok}^{${expLatex}}`;
          return {
            ok: true,
            action: 'input',
            latex,
            plainNumeric: '',
            keystrokes: buildKeystrokes(latex),
            steps: [
              `Áp dụng quy tắc lũy thừa (nhân cộng mũ, chia trừ mũ, lũy thừa của lũy thừa nhân mũ, $\\sqrt[m]{a^k} = a^{k/m}$):`,
              `$${expr} = ${latex}$.`
            ]
          };
        }
      }
    }

    // 6.8 Rewrite Log as `\log(c)` or `\log_b(c)` (`logarithms_2`)
    if (slug === 'logarithms_2' || /theo dạng\s*\$?\\log/i.test(lc)) {
      const formM = norm.match(/theo dạng\s*\$?\\log(?:_\{?([^}\s]+)\}?)?\s*\{?([a-zA-Z])\}?\$?/i);
      const blocks = extractMathBlocks(norm);
      const exprBlock = blocks.find((b) => /\\log|\\ln/.test(b) && (b.includes('+') || b.includes('-') || /\d\s*\\log/.test(b)));
      if (formM && exprBlock) {
        const baseStr = formM[1] || '10';
        const baseVal = evalExprT11(baseStr, {});
        const val = evalExprT11(exprBlock, {});
        if (Number.isFinite(baseVal) && Number.isFinite(val)) {
          const cVal = Math.pow(baseVal, val);
          const cFrac = floatToFracT11(cVal, 1000, 1e-6);
          const cLatex = cFrac ? cFrac.toLatex() : roundHalfUpNumber(cVal, 4);
          const latex = baseStr === '10' ? `\\log(${cLatex})` : `\\log_{${baseStr}}(${cLatex})`;
          return {
            ok: true,
            action: 'input',
            latex,
            plainNumeric: '',
            keystrokes: buildKeystrokes(latex),
            steps: [
              `Áp dụng tính chất lôgarit ($\\log a + \\log b = \\log(ab)$, $\\log a - \\log b = \\log(a/b)$, $k\\log a = \\log(a^k)$):`,
              `$${exprBlock} = ${latex}$.`
            ]
          };
        }
      }
    }

    // 6.9 Direct Numerical Evaluation of Radicals, Exponents & Logarithms (`simplify-radicals-and-exponentials`, `logarithms_1`, `logarithms_1.5`, `evaluate-logarithms-using-the-change-of-base-rule`)
    if (slug === 'simplify-radicals-and-exponentials' || slug === 'logarithms_1' || slug === 'logarithms_1.5' ||
        slug === 'evaluate-logarithms-using-the-change-of-base-rule' ||
        ((widgetType === 'numeric' || /\*\*\s*tính[.\s*]/i.test(lc)) && /\\log|\\ln|\\sqrt|\^/.test(norm) && !/\\lim/.test(norm) && !/'/.test(norm))) {
      const blocks = extractMathBlocks(norm);
      const exprBlock = blocks.find((b) => /\\log|\\ln|\\sqrt|\^/.test(b));
      if (exprBlock) {
        const cleaned = exprBlock.replace(/(?:=|\\approx)\s*$/, '').trim();
        const val = evalExprT11(cleaned, {});
        if (Number.isFinite(val)) {
          return buildAnswerPlan(val, {
            widgetType, choices, roundingDecimals: roundDec,
            steps: [`Tính giá trị biểu thức: $${cleaned} = ${roundDec !== null ? roundHalfUpNumber(val, roundDec) : (formatExactNumberT11(val)?.plainNumeric || roundHalfUpNumber(val, 4))}$.`]
          });
        }
      }
    }

    // 6.10 Universal Algebraic Equivalence for Exponents / Radicals / Logarithms Radio (`understanding-fractional-exponents`, `exponents_3`, `manipulating-fractional-exponents`, `properties-of-integer-exponents`, `powers-of-powers-int-exp`, `rewrite-logarithmic-expressions-using-the-change-of-base-rule`)
    if (widgetType === 'radio' && choices.length >= 2 &&
        (/bằng với|tương đương với|tương đương/i.test(lc) ||
         ['understanding-fractional-exponents', 'exponents_3', 'manipulating-fractional-exponents',
          'properties-of-integer-exponents', 'powers-of-powers-int-exp',
          'rewrite-logarithmic-expressions-using-the-change-of-base-rule'].includes(slug))) {
      const blocks = extractMathBlocks(norm);
      const targetExpr = blocks.find((b) => /\\sqrt|\^|\\log|\\ln|\\cdot/.test(b));
      if (targetExpr) {
        const cleanedTarget = targetExpr.replace(/=\s*\??\s*$/, '').trim();
        const targetAst = parseLatexToAST(cleanedTarget);
        // Log-magnitude AST evaluator: exact for arbitrarily tiny/huge powers like 7^{-56} or 2^{-70}*4^{-14} with ZERO IEEE-754 underflow/overflow!
        const evalSignedLogAST = (node, env) => {
          if (!node) return null;
          switch (node.op) {
            case 'num':
              if (!Number.isFinite(node.v)) return null;
              return node.v === 0 ? { s: 0, l: -Infinity } : { s: node.v > 0 ? 1 : -1, l: Math.log(Math.abs(node.v)) };
            case 'const':
              if (node.v === 'pi') return { s: 1, l: Math.log(Math.PI) };
              if (node.v === 'e') return { s: 1, l: 1 };
              return null;
            case 'var': {
              const v = Object.prototype.hasOwnProperty.call(env, node.v) ? env[node.v] : (node.v === 'e' ? Math.E : NaN);
              if (!Number.isFinite(v)) return null;
              return v === 0 ? { s: 0, l: -Infinity } : { s: v > 0 ? 1 : -1, l: Math.log(Math.abs(v)) };
            }
            case 'neg': {
              const a = evalSignedLogAST(node.a, env);
              return a ? { s: -a.s, l: a.l } : null;
            }
            case '*': {
              const L = evalSignedLogAST(node.l, env), R = evalSignedLogAST(node.r, env);
              if (!L || !R) return null;
              if (L.s === 0 || R.s === 0) return { s: 0, l: -Infinity };
              return { s: L.s * R.s, l: L.l + R.l };
            }
            case '/': {
              const L = evalSignedLogAST(node.l, env), R = evalSignedLogAST(node.r, env);
              if (!L || !R || R.s === 0) return null;
              if (L.s === 0) return { s: 0, l: -Infinity };
              return { s: L.s * R.s, l: L.l - R.l };
            }
            case '^': {
              const L = evalSignedLogAST(node.l, env);
              const expV = evalAST(node.r, env);
              if (!L || !Number.isFinite(expV)) return null;
              if (L.s === 0) return expV === 0 ? { s: 1, l: 0 } : (expV > 0 ? { s: 0, l: -Infinity } : null);
              if (L.s > 0) return { s: 1, l: expV * L.l };
              if (Math.abs(expV - Math.round(expV)) < 1e-9) {
                return { s: Math.abs(Math.round(expV)) % 2 === 0 ? 1 : -1, l: expV * L.l };
              }
              const fr = floatToFracT11(expV, 50, 1e-9);
              if (fr && fr.d % 2n === 1n) {
                return { s: fr.n % 2n === 0n ? 1 : -1, l: expV * L.l };
              }
              return null;
            }
            case 'nroot': {
              const nV = evalAST(node.n, env);
              const A = evalSignedLogAST(node.a, env);
              if (!A || !Number.isFinite(nV) || Math.abs(nV) < 1e-12) return null;
              if (A.s === 0) return { s: 0, l: -Infinity };
              if (A.s > 0) return { s: 1, l: A.l / nV };
              if (Math.abs(nV - Math.round(nV)) < 1e-9 && Math.abs(Math.round(nV)) % 2 === 1) {
                return { s: -1, l: A.l / nV };
              }
              return null;
            }
            case 'fn':
              if (node.fn === 'sqrt') {
                const A = evalSignedLogAST(node.a, env);
                if (!A || A.s < 0) return null;
                return A.s === 0 ? { s: 0, l: -Infinity } : { s: 1, l: 0.5 * A.l };
              }
              break;
            default:
              break;
          }
          // Fallback for additive / logarithmic expressions: direct evalAST
          const rawV = evalAST(node, env);
          if (!Number.isFinite(rawV)) return null;
          return rawV === 0 ? { s: 0, l: -Infinity } : { s: rawV > 0 ? 1 : -1, l: Math.log(Math.abs(rawV)) };
        };
        const sameSignedLog = (a, b) => {
          if (!a || !b || a.s !== b.s) return false;
          if (a.s === 0) return true;
          return Math.abs(a.l - b.l) <= 1e-5 * Math.max(1, Math.abs(a.l), Math.abs(b.l));
        };
        // Assign distinct positive non-1 values for EVERY variable letter a..z so x != y != z ALWAYS!
        const varLetters = 'abcdfghijklmnopqrstuvwxyz'.split('');
        const envFor = (k) => {
          const env = {};
          for (let j = 0; j < varLetters.length; j++) {
            env[varLetters[j]] = 1.67 + j * 0.413 + k * 0.917 + ((j * 7 + k * 3) % 11) * 0.053;
          }
          return env;
        };
        const testEnvs = [envFor(0), envFor(1), envFor(2)];
        const targetLogs = testEnvs.map((env) => evalSignedLogAST(targetAst, env));
        if (targetLogs.every(Boolean)) {
          const matched = [];
          for (let i = 0; i < choices.length; i++) {
            const cRaw = String(choices[i].content || choices[i].latex || '').trim();
            if (!cRaw || choices[i].isNoneOfTheAbove || /không có|none of/i.test(cRaw)) continue;
            const cExpr = normT11Latex(cRaw).replace(/\$/g, '').trim();
            const cAst = parseLatexToAST(cExpr);
            let okAll = true;
            for (let k = 0; k < testEnvs.length; k++) {
              const cLog = evalSignedLogAST(cAst, testEnvs[k]);
              if (!sameSignedLog(cLog, targetLogs[k])) {
                okAll = false; break;
              }
            }
            if (okAll) matched.push(i);
          }
          if (matched.length === 0) {
            const noneIdx = choices.findIndex((c) => c.isNoneOfTheAbove || /không có|none of/i.test(c.content || ''));
            if (noneIdx !== -1) matched.push(noneIdx);
          }
          if (matched.length > 0) {
            const steps = [
              `Rút gọn và đối chiếu biểu thức $${cleanedTarget}$ với từng phương án.`,
              `Các biểu thức tương đương chính xác: ${matched.map((i) => choices[i].content || 'Không có đáp án nào').join(', ')}.`
            ];
            return multipleSelect
              ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps }
              : { ok: true, action: 'radio', choiceIndex: matched[0], steps };
          }
        }
      }
    }

    return null;
  }

  // =========================================================================
  // 10. CHAPTER 8 SOLVER — Các quy tắc tính xác suất (4 exercises!)
  // =========================================================================
  function solveCh8ProbabilityRules(rawContent, choices, slug, widgetType, multipleSelect = false, info = {}) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();
    const F = getFracClass();

    // The same probability item occurs in quizzes with a quiz slug, not its exercise slug.
    const probabilityQuestion = /xác suất|P\s*\(/i.test(norm);
    const boldQuestions = Array.from(norm.matchAll(/\*\*([\s\S]*?)\*\*/g))
      .map((m) => m[1]).filter((s) => /xác suất|P\s*\(/i.test(s));
    const ask = (boldQuestions[boldQuestions.length - 1] || norm.slice(Math.max(0, norm.search(/(?:hỏi|tính)\s+(?:nếu|xác suất)/i))))
      .replace(/\$/g, '').toLowerCase();
    const plainProse = (raw) => {
      let text = String(raw || '').replace(/\\(?:qquad|quad|,|;|!|~)/g, ' ');
      for (let i = 0; i < 5; i++) text = text.replace(/\\(?:text|textbf|textrm|mathrm|blue[A-Z]?|green[A-Z]?|red[A-Z]?|purple[A-Z]?|orange[A-Z]?|gold[A-Z]?|maroon[A-Z]?|teal[A-Z]?|pink[A-Z]?)\s*\{([^{}]*)\}/g, '$1');
      return text.replace(/[${}*\u200d\u200b~]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    };

    // A single uniformly selected object: count the actual inventory, including overlapping attributes.
    if (probabilityQuestion && /chọn ngẫu nhiên(?: được)? một/.test(lc) &&
        /(?:chiếc|cái|đôi|bộ)\s+(?:áo|quần|mũ|nón|thắt lưng|cà vạt|váy|đầm|giày|dép|tất|vớ|túi|balo|khăn)/.test(lc)) {
      const text = plainProse(norm);
      const inventory = text.match(/(?:có|gồm|chứa)\s+(\d+\s+(?:(?:chiếc|cái|đôi|bộ)\s+)?(?:áo|quần|mũ|nón|thắt lưng|cà vạt|váy|đầm|giày|dép|tất|vớ|túi|balo|khăn)[^.]+)\./)?.[1];
      const events = text.match(/gọi\s+([a-z])\s+là biến cố\s+(.+?)\s+và\s+([a-z])\s+là biến cố\s+(.+?)\./);
      if (inventory && events) {
        const items = inventory.split(/,\s*|\s+và\s+/).map((s) => {
          const m = s.trim().match(/^(\d+)\s+(.+)$/);
          return m ? { count: Number(m[1]), desc: m[2] } : null;
        }).filter(Boolean);
        // Longest-first lists so "xanh dương" beats "xanh" and "áo khoác" beats "áo"
        const colors = [
          'xanh da trời', 'xanh lá cây', 'xanh dương', 'xanh lam', 'xanh lá', 'xanh lục',
          'hồng', 'nâu', 'xám', 'bạc', 'đỏ', 'đen', 'trắng', 'vàng', 'tím', 'cam', 'be', 'xanh'
        ];
        const kinds = [
          'áo khoác', 'áo sơ mi', 'áo phông', 'áo thun', 'áo len', 'áo',
          'quần dài', 'quần đùi', 'quần jean', 'quần',
          'thắt lưng', 'cà vạt', 'mũ', 'nón', 'váy', 'đầm',
          'giày', 'dép', 'tất', 'vớ', 'túi', 'balo', 'khăn'
        ];
        const canonColor = (s) => s.replace(/xanh lam|xanh da trời/g, 'xanh dương').replace(/xanh lục|xanh lá cây/g, 'xanh lá');
        const canonKind = (s) => (s === 'nón' ? 'mũ' : s === 'vớ' ? 'tất' : s);
        const detectColor = (s) => {
          const cs = canonColor(s);
          for (const c of colors) {
            const cc = canonColor(c);
            if (cs.includes(cc)) return cc;
          }
          return null;
        };
        const detectKind = (s) => {
          for (const k of kinds) {
            if (s.includes(k)) return canonKind(k);
          }
          return null;
        };
        const taggedItems = items.map((it) => ({
          ...it,
          color: detectColor(it.desc),
          kind: detectKind(it.desc)
        }));
        const predicate = (event) => {
          const evColor = detectColor(event);
          const evKind = detectKind(event);
          if (!evColor && !evKind) return null;
          return (item) => (!evColor || item.color === evColor) && (!evKind || item.kind === evKind);
        };
        const a = predicate(events[2]), b = predicate(events[4]);
        if (taggedItems.length >= 3 && a && b) {
          const N = taggedItems.reduce((n, item) => n + item.count, 0);
          const nA = taggedItems.filter(a).reduce((n, item) => n + item.count, 0);
          const nB = taggedItems.filter(b).reduce((n, item) => n + item.count, 0);
          const nAB = taggedItems.filter((item) => a(item) && b(item)).reduce((n, item) => n + item.count, 0);
          const query = norm.match(/(?:tính|tìm)\s*\$?P\s*\([^)]*(\\cup|\\cap)[^)]*\)/i);
          const parenExplInv = norm.match(/P\s*\([^)]*(?:\\cup|\\cap)[^)]*\)\s*\$?\s*\(([^)]+)\)/i);
          const isUnionInv = query && (query[1] === '\\cup' || (parenExplInv && /\bhoặc\b/i.test(parenExplInv[1]) && !/\bvà\b/i.test(parenExplInv[1])));
          if (N > 0 && query) return buildAnswerPlan((isUnionInv ? nA + nB - nAB : nAB) / N, { widgetType, choices,
            steps: [`Danh sách có ${N} món đồ đồng khả năng; n(A)=${nA}, n(B)=${nB}, n(A∩B)=${nAB}.`,
              isUnionInv ? `$P(A\\cup B)=(${nA}+${nB}-${nAB})/${N}$.` : `$P(A\\cap B)=${nAB}/${N}$.`] });
        }
      }
    }

    // Multi-input inclusion-exclusion keys / sets probability (e.g. 140/80 school keys or 300 lớp 10 students -> 4 exact fractions)
    if (probabilityQuestion && (info.inputCount >= 4 || (norm.match(/\[\[☃\s*(?:input-number|numeric-input)/g) || []).length >= 4)) {
      const preAsk = norm.split(/\*\*tính/i)[0];
      const countSlice = /trong số/i.test(preAsk) ? preAsk.slice(preAsk.search(/trong số/i)) : preAsk;
      const cleanPre = countSlice.replace(/(?:lớp|khối|năm|tháng|tuần|ngày|nhóm|đội|trường|bài|câu)\s*\$?\d+[a-zA-Z]?\d*\$?/gi, '');
      const numToks = Array.from(cleanPre.matchAll(/\$(\d+)\$/g)).map((m) => Number(m[1]));
      if (numToks.length >= 4) {
        const [totalN, n1, n2, nBoth] = numToks.slice(-4);
        if (totalN > 0 && n1 <= totalN && n2 <= totalN && nBoth <= Math.min(n1, n2)) {
          const evMatch = plainProse(norm).match(/gọi\s+([a-z])\s+là\s+biến cố\s+(.+?)\s+và\s+([a-z])\s+là\s+biến cố\s+(.+?)\./);
          const L1 = evMatch ? evMatch[1].toUpperCase() : 'C';
          const L2 = evMatch ? evMatch[3].toUpperCase() : 'T';
          const asks = Array.from(norm.matchAll(/P\s*\(([^)]+)\)/gi)).map((m) => m[1]);
          const answers = [];
          const steps = [`Tổng số phần tử không gian mẫu: $n(\\Omega) = ${totalN}$, $n(${L1}) = ${n1}$, $n(${L2}) = ${n2}$, $n(${L1}\\cap ${L2}) = ${nBoth}$.`];
          for (const qExpr of asks.slice(0, 4)) {
            let num = NaN;
            if (/\\cup/.test(qExpr)) num = n1 + n2 - nBoth;
            else if (/\\cap/.test(qExpr)) num = nBoth;
            else if (new RegExp(`\\b${L1}\\b`, 'i').test(qExpr)) num = n1;
            else if (new RegExp(`\\b${L2}\\b`, 'i').test(qExpr)) num = n2;
            if (!Number.isFinite(num)) break;
            const fr = new F(num, totalN);
            const pStr = fr.toPlainFraction();
            answers.push(pStr);
            steps.push(`$P(${qExpr}) = \\frac{${num}}{${totalN}} = ${fr.toLatex()}$.`);
          }
          if (answers.length >= 4) {
            return { ok: true, action: 'multi_widget', inputs: answers.slice(0, 4), steps };
          }
        }
      }
    }

    // Student-pair (`Nhóm 1..6`) or Outfit (`Bộ số 1..6`) sample-space tables asking P(A ∪ B) or P(A ∩ B)
    if (probabilityQuestion && /\|/.test(rawContent) && /(?:nhóm|bộ\s*số|bộ)\s*\$?1\$?/i.test(norm) && /P\s*\([^)]*(?:\\cup|\\cap)/i.test(norm)) {
      const tableLines = rawContent.split(/\r?\n/).filter((l) => l.includes('|'));
      let headerCols = [];
      const rowData = [];
      for (const ln of tableLines) {
        if (/^\s*[-:| ]+$/.test(ln)) continue;
        const cells = ln.split('|').map((s) => plainProse(s));
        if (cells.length < 3) continue;
        if (!rowData.length && headerCols.length === 0 && !/^(?:nhóm|bộ\s*số|bộ|kết quả)\s*\d+$/.test(cells[0])) {
          headerCols = cells.filter(Boolean);
          continue;
        }
        const idM = cells[0].match(/^(?:nhóm|bộ\s*số|bộ|kết quả)\s*(\d+)$/);
        if (idM) rowData.push(cells.slice(1).filter((v) => v !== ''));
      }
      const queryM = norm.match(/(?:tính|tìm)\s*\$?P\s*\([^)]*(\\cup|\\cap)[^)]*\)/i);
      const evDefs = plainProse(norm).match(/gọi\s+a\s+là\s+biến cố\s+(.+?)\s+và\s+b\s+là\s+biến cố\s+(.+?)[.\n]/);
      if (rowData.length >= 2 && queryM && evDefs) {
        const parenExpl = norm.match(/P\s*\([^)]*(?:\\cup|\\cap)[^)]*\)\s*\$?\s*\(([^)]+)\)/i);
        let isUnion = queryM[1] === '\\cup';
        if (!isUnion && parenExpl && /\bhoặc\b/i.test(parenExpl[1]) && !/\bvà\b/i.test(parenExpl[1])) {
          isUnion = true; // Vietnamese KAV typo: writes P(A ∩ B) but parenthetical "(... hoặc ...)" + grading key expect P(A ∪ B)!
        }
        let predA = null, predB = null;
        // Variant 1: Two-student gender selection table (An, Mai, Duy...)
        const femaleListM = plainProse(norm).match(/(?:bạn\s+)?nữ\s*\(([^)]+)\)/);
        const maleListM = plainProse(norm).match(/(?:bạn\s+)?nam\s*\(([^)]+)\)/);
        if (femaleListM || maleListM) {
          const extractNames = (txt) => txt ? txt.split(/,|\s+và\s+/).map((x) => x.trim()).filter(Boolean) : [];
          const females = new Set(extractNames(femaleListM?.[1]));
          const males = new Set(extractNames(maleListM?.[1]));
          const genderOf = (nm) => females.has(nm) ? 'F' : (males.has(nm) ? 'M' : '?');
          const makeStudentPred = (evTxt) => {
            const hasNu = /(?:^|\s)nữ(?=$|\s|[.,;)])/.test(evTxt);
            const hasNam = /(?:^|\s)nam(?=$|\s|[.,;)])/.test(evTxt);
            const wantG = hasNu && !hasNam ? 'F' : (hasNam && !hasNu ? 'M' : null);
            if (wantG && /(?:đầu tiên|thứ nhất|thứ 1)/.test(evTxt)) return (r) => genderOf(r[0]) === wantG;
            if (wantG && /(?:thứ hai|thứ 2)/.test(evTxt)) return (r) => genderOf(r[1]) === wantG;
            if (wantG && /(?:đều là|cả hai)/.test(evTxt)) return (r) => r.length >= 2 && r.every((nm) => genderOf(nm) === wantG);
            if (wantG && /ít nhất một/.test(evTxt)) return (r) => r.some((nm) => genderOf(nm) === wantG);
            if (/một nam.*một nữ|một nữ.*một nam/.test(evTxt)) return (r) => r.length >= 2 && genderOf(r[0]) !== genderOf(r[1]);
            return null;
          };
          predA = makeStudentPred(evDefs[1]);
          predB = makeStudentPred(evDefs[2]);
        }
        // Variant 2: Outfit / Category table with column headers (Áo | Quần | Cà vạt)
        if ((!predA || !predB) && headerCols.length >= 2) {
          const makeColPred = (evTxt) => {
            const matchers = [];
            for (let ci = 0; ci < headerCols.length; ci++) {
              const colNm = headerCols[ci];
              const colVals = [...new Set(rowData.map((r) => r[ci]).filter(Boolean))];
              for (const val of colVals) {
                if (evTxt.includes(`${colNm} ${val}`) || evTxt.includes(`${colNm} màu ${val}`)) {
                  matchers.push((r) => r[ci] === val);
                }
              }
            }
            if (!matchers.length) {
              for (let ci = 0; ci < headerCols.length; ci++) {
                const colVals = [...new Set(rowData.map((r) => r[ci]).filter(Boolean))];
                for (const val of colVals) {
                  if (val.length >= 2 && evTxt.includes(val)) matchers.push((r) => r[ci] === val);
                }
              }
            }
            return matchers.length ? (r) => matchers.every((m) => m(r)) : null;
          };
          predA = predA || makeColPred(evDefs[1]);
          predB = predB || makeColPred(evDefs[2]);
        }
        if (predA && predB) {
          const N = rowData.length;
          const cnt = rowData.filter((r) => isUnion ? (predA(r) || predB(r)) : (predA(r) && predB(r))).length;
          return buildAnswerPlan(cnt / N, {
            widgetType, choices,
            steps: [
              `Không gian mẫu gồm $${N}$ kết quả đồng khả năng từ bảng.`,
              `Đếm số kết quả thuận lợi cho biến cố $${isUnion ? 'A \\cup B' : 'A \\cap B'}$ được $${cnt}$ → xác suất $= \\frac{${cnt}}{${N}}$.`
            ]
          });
        }
      }
    }

    // Describe an explicit subset of a Cartesian-product / sample-space table (sandwiches, outfits, student pairs, match scores).
    if (/tập(?:\s*hợp)?\s*con.*không gian mẫu/.test(lc) && choices.length >= 2 && /\|/.test(rawContent) && !/bạn thắng|nguyên tắc.*thắng/.test(lc)) {
      const rows = new Map();
      let tableCols = [];
      for (const line of rawContent.split(/\r?\n/)) {
        const cells = line.split('|').map((s) => s.trim());
        if (cells.length < 3 || /^\s*[-:| ]+$/.test(line)) continue;
        if (!rows.size && !tableCols.length && !/(?:sandwich|kết quả|outcome|trang phục|bộ đồ|bộ quần áo|bộ|kiểu|lựa chọn|món|tổ hợp|trận)\s*(?:đấu\s*)?\d+/i.test(plainProse(cells[0]))) {
          tableCols = cells.filter(Boolean).map(plainProse);
          continue;
        }
        const id = plainProse(cells[0]).match(/(?:sandwich|kết quả|outcome|trang phục|bộ đồ|bộ quần áo|bộ|kiểu|lựa chọn|món|tổ hợp|trận(?:\s*đấu)?)\s*(\d+)/)?.[1];
        if (id && !rows.has(Number(id))) rows.set(Number(id), { values: cells.slice(1).map(plainProse), selected: /\\red/.test(cells[0]) });
      }
      const subset = new Set([...rows].filter(([, r]) => r.selected).map(([id]) => id));
      const list = rawContent.match(/bao gồm(?:\s+kết quả của|\s+các)?[^\n]+?([\d$,{ }]+(?:\s*và\s*\$?\d+\$?)?)\s*thì/i)?.[1];
      if (list) for (const m of list.matchAll(/\d+/g)) subset.add(Number(m[0]));

      // Specialized Semantic Match #3 (Gender-tagged student pairs) & #22 (Two-team match score tables)
      if (rows.size >= 4 && subset.size && [...subset].every((id) => rows.has(id))) {
        const proseAll = plainProse(norm);
        const boysM = proseAll.match(/([^.,;]+?)\s*,?\s*là con trai/) || proseAll.match(/hai bạn nam\s*\(([^)]+)\)/);
        const girlsM = proseAll.match(/([^.,;]+?)\s*,?\s*là con gái/) || proseAll.match(/hai bạn nữ\s*\(([^)]+)\)/);
        const sampleFirst = [...rows.values()][0]?.values || [];
        const isScoreTable = sampleFirst.length >= 2 && sampleFirst.every((v) => /^\d+$/.test(v));

        if (boysM && girlsM) {
          const splitNames = (txt) => txt.split(/,|\s+và\s+/).map((x) => x.trim()).filter(Boolean);
          const boyTokens = new Set(splitNames(boysM[1]));
          const girlTokens = new Set(splitNames(girlsM[1]));
          const allRowNames = new Set([...rows.values()].flatMap((r) => r.values));
          const boysSet = new Set([...allRowNames].filter((nm) => boyTokens.has(nm)));
          const girlsSet = new Set([...allRowNames].filter((nm) => girlTokens.has(nm) && !boyTokens.has(nm)));
          if (boysSet.size >= 1 && girlsSet.size >= 1) {
            const col0Name = (tableCols[0] || '').trim();
            const col1Name = (tableCols[1] || '').trim();
            const evalGenderAtom = (p, row) => {
              const nb = row.values.filter((v) => boysSet.has(v)).length;
              const ng = row.values.filter((v) => girlsSet.has(v)).length;
              const hasMixed = nb >= 1 && ng >= 1;
              const neg = /(?<![a-zà-ỹ])không\s+(?:có|phải|gồm)(?![a-zà-ỹ])/.test(p);
              // Role-specific clause (e.g. "một bạn nữ là người trình bày")
              if (col0Name && p.includes(col0Name)) {
                const wantG = /(?<![a-zà-ỹ])nữ(?![a-zà-ỹ])/.test(p) ? 'F' : (/(?<![a-zà-ỹ])nam(?![a-zà-ỹ])/.test(p) ? 'M' : null);
                if (wantG) {
                  const ok = wantG === 'F' ? girlsSet.has(row.values[0]) : boysSet.has(row.values[0]);
                  return neg ? !ok : ok;
                }
              }
              if (col1Name && p.includes(col1Name)) {
                const wantG = /(?<![a-zà-ỹ])nữ(?![a-zà-ỹ])/.test(p) ? 'F' : (/(?<![a-zà-ỹ])nam(?![a-zà-ỹ])/.test(p) ? 'M' : null);
                if (wantG) {
                  const ok = wantG === 'F' ? girlsSet.has(row.values[1]) : boysSet.has(row.values[1]);
                  return neg ? !ok : ok;
                }
              }
              if (/(?:một|1)\s*(?:bạn\s*)?nam\s+và\s+(?:một|1)\s*(?:bạn\s*)?nữ|(?:một|1)\s*(?:bạn\s*)?nữ\s+và\s+(?:một|1)\s*(?:bạn\s*)?nam|nam và nữ/.test(p)) {
                return neg ? !hasMixed : hasMixed;
              }
              if (/hai\s*(?:bạn\s*)?nữ|2\s*(?:bạn\s*)?nữ|cả hai[^.,;]*nữ/.test(p)) return neg ? ng !== 2 : ng === 2;
              if (/hai\s*(?:bạn\s*)?nam|2\s*(?:bạn\s*)?nam|cả hai[^.,;]*nam/.test(p)) return neg ? nb !== 2 : nb === 2;
              if (/(?<![a-zà-ỹ])nữ(?![a-zà-ỹ])/.test(p) && !/(?<![a-zà-ỹ])nam(?![a-zà-ỹ])/.test(p)) return neg ? ng === 0 : ng >= 1;
              if (/(?<![a-zà-ỹ])nam(?![a-zà-ỹ])/.test(p) && !/(?<![a-zà-ỹ])nữ(?![a-zà-ỹ])/.test(p)) return neg ? nb === 0 : nb >= 1;
              return null;
            };
            const evalGenderClause = (cl, row) => {
              // Handle "không có hai bạn nam và không có hai bạn nữ" / role conjunctions cleanly
              const orParts = cl.split(/\s+hoặc\s+/);
              return orParts.some((orP) => {
                // Keep "một nam và một nữ" intact before splitting on "và"
                const protectedP = orP.replace(/(một|1)\s*(?:bạn\s*)?(nam|nữ)\s+và\s+(một|1)\s*(?:bạn\s*)?(nam|nữ)/g, (m) => m.replace(/\s+và\s+/, ' __AND__ '));
                const andParts = protectedP.split(/\s+và\s+/).map((s) => s.replace(/__AND__/g, 'và'));
                let any = false;
                for (const ap of andParts) {
                  const res = evalGenderAtom(ap, row);
                  if (res === null) return false;
                  any = true;
                  if (!res) return false;
                }
                return any;
              });
            };
            const gMatched = [];
            for (let i = 0; i < choices.length; i++) {
              const chTxt = plainProse(choices[i].content || choices[i].text);
              const ids = [...rows].filter(([, row]) => evalGenderClause(chTxt, row)).map(([id]) => id);
              if (ids.length === subset.size && ids.every((id) => subset.has(id))) gMatched.push(i);
            }
            if (gMatched.length) {
              return multipleSelect || gMatched.length > 1
                ? { ok: true, action: 'multi_radio', choiceIndices: gMatched, choiceIndex: gMatched[0], steps: [`Kiểm tra giới tính từng cặp trong bảng đối chiếu tập con {${[...subset].join(', ')}}.`] }
                : { ok: true, action: 'radio', choiceIndex: gMatched[0], steps: [`Đối chiếu giới tính từng cặp → chọn đáp án ${String.fromCharCode(65 + gMatched[0])}.`] };
            }
          }
        } else if (isScoreTable && tableCols.length >= 2) {
          const team1Col = tableCols[0];
          const sMatched = [];
          for (let i = 0; i < choices.length; i++) {
            const chTxt = plainProse(choices[i].content || choices[i].text);
            const pred = (row) => {
              const s0 = Number(row.values[0]), s1 = Number(row.values[1]);
              const oppMentioned = /đối thủ|đối phương/.test(chTxt);
              const targetIsTeam1 = !oppMentioned;
              if (/không\s+hòa/.test(chTxt) || /thắng\s+hoặc\s+thua|thua\s+hoặc\s+thắng/.test(chTxt)) return s0 !== s1;
              if (/thắng\s+hoặc\s+hòa|hòa\s+hoặc\s+thắng/.test(chTxt)) return targetIsTeam1 ? s0 >= s1 : s1 >= s0;
              if (/thua\s+hoặc\s+hòa|hòa\s+hoặc\s+thua/.test(chTxt)) return targetIsTeam1 ? s0 <= s1 : s1 <= s0;
              if (/không\s+thắng/.test(chTxt)) return targetIsTeam1 ? s0 <= s1 : s1 <= s0;
              if (/không\s+thua/.test(chTxt)) return targetIsTeam1 ? s0 >= s1 : s1 >= s0;
              if (/\bthắng\b/.test(chTxt)) return targetIsTeam1 ? s0 > s1 : s1 > s0;
              if (/\bthua\b/.test(chTxt)) return targetIsTeam1 ? s0 < s1 : s1 < s0;
              if (/\bhòa\b/.test(chTxt)) return s0 === s1;
              return false;
            };
            const ids = [...rows].filter(([, row]) => pred(row)).map(([id]) => id);
            if (ids.length === subset.size && ids.every((id) => subset.has(id))) sMatched.push(i);
          }
          if (sMatched.length) {
            return multipleSelect || sMatched.length > 1
              ? { ok: true, action: 'multi_radio', choiceIndices: sMatched, choiceIndex: sMatched[0], steps: [`So sánh tỉ số cột ${team1Col} với đối thủ đối chiếu tập trận {${[...subset].join(', ')}}.`] }
              : { ok: true, action: 'radio', choiceIndex: sMatched[0], steps: [`Đối chiếu kết quả từng trận → chọn đáp án ${String.fromCharCode(65 + sMatched[0])}.`] };
          }
        }
      }

      const attributes = [...new Set([...rows.values()].flatMap((r) => r.values))].filter(Boolean).sort((a, b) => b.length - a.length);
      if (rows.size >= 4 && subset.size && [...subset].every((id) => rows.has(id))) {
        const matched = [];
        for (let i = 0; i < choices.length; i++) {
          const choice = plainProse(choices[i].content || choices[i].text);
          const clauses = choice.split(/\s+hoặc\s+/).map((part) => part.split(/\s+và\s+/));
          let understood = true;
          const clausePredicates = clauses.map((andParts) => andParts.map((part) => {
            const attrs = attributes.filter((attr) => part.includes(attr) && !attributes.some((longer) => longer.length > attr.length && longer.includes(attr) && part.includes(longer)));
            if (!attrs.length) { understood = false; return () => false; }
            return (row) => attrs.every((attr) => {
              const idxAttr = part.indexOf(attr);
              const prefix = part.slice(0, idxAttr);
              const negative = /không[^,.;]{0,25}$/.test(prefix);
              // Column-aware matching: e.g. "áo sơ mi đen" checks column 0 ("áo"), NOT column 1 ("quần")!
              let colIdx = -1, bestColPos = -1;
              for (let ci = 0; ci < tableCols.length; ci++) {
                const colNm = tableCols[ci];
                if (!colNm) continue;
                const pos = prefix.lastIndexOf(colNm);
                if (pos > bestColPos && idxAttr - pos <= 28) {
                  bestColPos = pos;
                  colIdx = ci;
                }
              }
              const hit = colIdx >= 0 ? row.values[colIdx] === attr : row.values.includes(attr);
              return negative ? !hit : hit;
            });
          }));
          if (!understood) continue;
          const ids = [...rows].filter(([, row]) => clausePredicates.some((andParts) => andParts.every((p) => p(row)))).map(([id]) => id);
          if (ids.length === subset.size && ids.every((id) => subset.has(id))) matched.push(i);
        }
        if (matched.length) return multipleSelect ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0],
          steps: [`Lọc từng dòng theo nội dung đáp án; các dòng thỏa phải đúng bằng {${[...subset].join(', ')}}.`] }
          : matched.length === 1 ? { ok: true, action: 'radio', choiceIndex: matched[0], steps: [`Đối chiếu từng dòng: chỉ phương án ${String.fromCharCode(65 + matched[0])} mô tả đúng tập {${[...subset].join(', ')}}.`] } : null;
      }
    }

    // Comparing the intersection/union of two distinct faces on a pair of dice.
    if (/xúc xắc/.test(lc) && /(?:một cặp|hai con|hai viên)/.test(lc) && /cho rằng/.test(lc) && choices.length >= 2) {
      const claim = norm.replace(/\*/g, '').match(/cho rằng\s+xác suất\s+([\s\S]+?)\s+(lớn hơn|nhỏ hơn|bằng)\s+xác suất\s+([\s\S]+?)\./i);
      const faceWords = { một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6 };
      const pairEvent = (clause) => {
        const values = Array.from(clause.toLowerCase().matchAll(/số\s*\$?(một|hai|ba|bốn|năm|sáu|[1-6])\$?/g)).map((m) => faceWords[m[1]] || Number(m[1]));
        if (values.length !== 2 || values[0] === values[1]) return null;
        if (!/\s+và\s+|hoặc/.test(clause)) return null;
        return { values, union: /hoặc/.test(clause) };
      };
      const e1 = claim && pairEvent(claim[1]), e2 = claim && pairEvent(claim[3]);
      if (e1 && e2) {
        const count = (event) => {
          let n = 0;
          for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) {
            const a = i === event.values[0] || j === event.values[0], b = i === event.values[1] || j === event.values[1];
            if (event.union ? a || b : a && b) n++;
          }
          return n;
        };
        const n1 = count(e1), n2 = count(e2);
        const truth = claim[2] === 'lớn hơn' ? n1 > n2 : claim[2] === 'nhỏ hơn' ? n1 < n2 : n1 === n2;
        const speaker = norm.match(/([A-ZÀ-Ỹ][a-zà-ỹ]+)\s+cho rằng/)?.[1];
        const opponent = norm.match(/([A-ZÀ-Ỹ][a-zà-ỹ]+)\s+không đồng ý/)?.[1];
        const winner = truth ? speaker : opponent;
        const idx = winner ? choices.findIndex((c) => new RegExp(`(?:^|\\s)${winner}(?:\\s|$)`, 'i').test(String(c.content || c.text || '').replace(/\*/g, ''))) : -1;
        if (idx >= 0) return { ok: true, action: 'radio', choiceIndex: idx,
          steps: [`Liệt kê 36 cặp kết quả: biến cố thứ nhất có ${n1} kết quả, biến cố thứ hai có ${n2} kết quả.`,
            `So sánh $${n1}/36$ với $${n2}/36$: ${winner} đúng.`] };
      }
    }

    // Enumerate the product sample space rather than guess from numbers in the story.
    if (probabilityQuestion && /đồng xu/.test(lc) && /xúc xắc/.test(lc) && !/không gian mẫu|bạn thắng|hòa/.test(lc)) {
      const plain = norm.replace(/\$/g, '');
      const faceM = plain.match(/xúc xắc\s*(\d+|bốn|sáu|tám|mười hai|mười)\s*mặt/i);
      const faces = faceM ? ({ bốn: 4, sáu: 6, tám: 8, mười: 10, 'mười hai': 12 }[faceM[1].toLowerCase()] || Number(faceM[1])) : 6;
      // Extract the actual question event clause after "xác suất" and strip the die-size phrase ("xúc xắc 6 mặt")
      const askEvent = (ask.includes('xác suất') ? ask.slice(ask.lastIndexOf('xác suất')) : ask)
        .replace(/(?:một\s+)?(?:con\s+)?xúc xắc\s*(?:\d+|bốn|sáu|tám|mười hai|mười)\s*mặt/gi, '');
      const coinSide = /ngửa/.test(askEvent) ? 0 : /sấp/.test(askEvent) ? 1 : null;
      const parseDiePred = (cl) => {
        if (/số nguyên tố/.test(cl)) return (n) => n >= 2 && [2, 3, 5, 7, 11, 13, 17, 19].includes(n);
        if (/chẵn/.test(cl)) return (n) => n % 2 === 0;
        if (/lẻ/.test(cl)) return (n) => n % 2 === 1;
        const divM = cl.match(/chia hết cho\s*(\d+)/);
        if (divM) { const k = Number(divM[1]); return k > 0 ? (n) => n % k === 0 : null; }
        const geM = cl.match(/(?:không nhỏ hơn|lớn hơn hoặc bằng|ít nhất|tối thiểu)\s*(\d+)/);
        if (geM) { const k = Number(geM[1]); return (n) => n >= k; }
        const leM = cl.match(/(?:không lớn hơn|nhỏ hơn hoặc bằng|nhiều nhất|tối đa|không quá)\s*(\d+)/);
        if (leM) { const k = Number(leM[1]); return (n) => n <= k; }
        const gtM = cl.match(/(?:lớn hơn|nhiều hơn|trên)\s*(\d+)/);
        if (gtM) { const k = Number(gtM[1]); return (n) => n > k; }
        const ltM = cl.match(/(?:nhỏ hơn|ít hơn|dưới|bé hơn)\s*(\d+)/);
        if (ltM) { const k = Number(ltM[1]); return (n) => n < k; }
        const neM = cl.match(/(?:khác|không phải(?:\s+mặt)?|không có(?:\s+số)?|không ra)\s*(?:số\s*)?(\d+)/);
        if (neM) { const k = Number(neM[1]); return (n) => n !== k; }
        const eqM = cl.match(/(?:bằng|số chấm|mặt có|có|mặt|số)\s*(\d+)(?:\s*chấm)?/);
        if (eqM) { const k = Number(eqM[1]); return (n) => n === k; }
        return null;
      };
      const dieTest = parseDiePred(askEvent);
      const askNoCmp = askEvent.replace(/(?:lớn|nhỏ) hơn hoặc bằng/g, '');
      const isUnionOp = /\bhoặc\b|\\cup/.test(askNoCmp);
      const mixedOps = isUnionOp && /\bvà\b|\\cap/.test(askNoCmp);
      if (coinSide !== null && dieTest && faces > 0 && faces <= 100 && !mixedOps) {
        let count = 0;
        for (let c = 0; c < 2; c++) for (let d = 1; d <= faces; d++) {
          if (isUnionOp ? c === coinSide || dieTest(d) : c === coinSide && dieTest(d)) count++;
        }
        return buildAnswerPlan(count / (2 * faces), { widgetType, choices,
          steps: [`Đồng xu và xúc xắc tạo $2 \\times ${faces} = ${2 * faces}$ kết quả đồng khả năng.`,
            `Đếm được ${count} kết quả thỏa yêu cầu; $P = \\frac{${count}}{${2 * faces}}$.`] });
      }
    }

    // 8.1a Cyclic 2-Player Game Subset Description (Rock-Paper-Scissors / Fire-Water-Sponge 9-outcome table, coin+die game, OR numeric spinner prose sets!)
    if ((slug === 'describing-subsets-of-sample-spaces' || /tập(?:\s*hợp)?\s*con.*không gian mẫu/i.test(lc)) &&
        /thắng.*(?:thắng|hòa)/i.test(lc) && choices.length >= 2) {
      const youWin = new Set();
      const friendWin = new Set();
      const tie = new Set();
      const subIds = new Set();
      let totalOutcomes = 0;

      // Branch A: Table-based 2-player game (Fire-Water-Sponge / RPS / Coin+Die)
      const beats = {};
      for (const wm of lc.matchAll(/([a-zà-ỹ\s]{2,20}?)\s+thắng\s+([a-zà-ỹ\s]{2,20}?)(?=[,.;]|\s+và\s+|$)/gi)) {
        const a = wm[1].trim().replace(/.*(?:nguyên tắc|là|rằng)\s*:?\s*/i, '').trim().replace(/^(?:và|còn|nhưng|thì)\s+/i, '').trim();
        const b = wm[2].trim();
        if (a && b && a !== b) beats[a] = b;
      }
      const gameRows = [];
      for (const line of rawContent.split(/\r?\n/)) {
        if (!line.includes('|') || /^[\s|:-]+$/.test(line)) continue;
        const cells = line.split('|').map((c) => c.trim());
        if (cells.length < 3) continue;
        const km = cells[0].match(/(?:kết quả|outcome)\s*\$?(\d+)\$?/i);
        if (!km) continue;
        const id = parseInt(km[1], 10);
        const you = cells[1].toLowerCase().trim();
        const friend = cells[2].toLowerCase().trim();
        const isRed = /\\red\b/i.test(cells[0]);
        gameRows.push({ id, you, friend, isRed });
      }
      for (const r of gameRows) if (r.isRed) subIds.add(r.id);
      const listM = rawContent.match(/bao gồm(?:\s+các)?\s+kết quả\s*([^\n]+?)\s*thì/i);
      if (listM) {
        for (const nm of listM[1].matchAll(/\d+/g)) subIds.add(parseInt(nm[0], 10));
      }
      const allSets = Array.from(rawContent.matchAll(/([A-Z])\s*=\s*\\?\{([^}]+)\\?\}/g));
      const subSetMatch = allSets.find((m) => m[1] !== 'S') || allSets[allSets.length - 1];
      if (subSetMatch && subIds.size === 0) {
        for (const nm of subSetMatch[2].matchAll(/\d+/g)) subIds.add(parseInt(nm[0], 10));
      }
      const winClause = lc.match(/(?:^|[.,;\s])bạn\s+(?:giành chiến\s+|sẽ\s+)?thắng\s+nếu\s*([^.]+)\./)?.[1];
      const friendClause = lc.match(/bạn của bạn\s+(?:giành chiến\s+|sẽ\s+)?thắng\s+nếu\s*([^.]+)\./)?.[1];
      const tieClause = lc.match(/(?:hai bạn|trò chơi)\s+(?:sẽ\s+)?hòa\s+nếu\s*([^.]+)\./)?.[1];
      const coinDieRule = (clause) => {
        if (!clause) return null;
        const side = /ngửa/.test(clause) ? 'ngửa' : /sấp/.test(clause) ? 'sấp' : null;
        const parity = /lẻ/.test(clause) ? 1 : /chẵn/.test(clause) ? 0 : null;
        return side !== null && parity !== null ? { side, parity } : null;
      };
      const youRule = coinDieRule(winClause), otherRule = coinDieRule(friendClause);
      const coinGame = /đồng xu/.test(lc) && /xúc xắc/.test(lc) && youRule && otherRule &&
        gameRows.length >= 6 && gameRows.every((r) => /ngửa|sấp/.test(`${r.you} ${r.friend}`) && /\d/.test(`${r.you} ${r.friend}`));

      if (gameRows.length >= 6 && (Object.keys(beats).length >= 3 || coinGame)) {
        totalOutcomes = gameRows.length;
        for (const r of gameRows) {
          if (coinGame) {
            const row = `${r.you} ${r.friend}`;
            const die = Number(row.match(/\d+/)?.[0]);
            const satisfies = (rule) => row.includes(rule.side) && die % 2 === rule.parity;
            if (satisfies(youRule)) youWin.add(r.id);
            else if (satisfies(otherRule)) friendWin.add(r.id);
            else tie.add(r.id);
          } else if (r.you === r.friend) tie.add(r.id);
          else if (beats[r.you] === r.friend) youWin.add(r.id);
          else if (beats[r.friend] === r.you) friendWin.add(r.id);
        }
      } else if (winClause && friendClause && tieClause) {
        // Branch B: Prose numeric-set game (e.g. 9-section spinner: S={1..9}, win {1,4,7}, friend {2,5,8}, tie {3,6,9})
        const grabNums = (cl) => Array.from(String(cl || '').matchAll(/\d+/g)).map((m) => parseInt(m[0], 10));
        for (const n of grabNums(winClause)) youWin.add(n);
        for (const n of grabNums(friendClause)) friendWin.add(n);
        for (const n of grabNums(tieClause)) tie.add(n);
        totalOutcomes = youWin.size + friendWin.size + tie.size;
      }

      if (totalOutcomes >= 3 && subIds.size > 0 && youWin.size > 0 && friendWin.size > 0) {
        const eqSet = (s1, s2) => s1.size === s2.size && Array.from(s1).every((x) => s2.has(x));
        const unionSets = (...sets) => { const u = new Set(); sets.forEach((s) => s.forEach((x) => u.add(x))); return u; };
        const matched = [];
        for (let i = 0; i < choices.length; i++) {
          const ct = String(choices[i].content || choices[i].text || '').toLowerCase();
          let cand = null;
          // Strict Boolean semantics: "không thắng VÀ không hòa" = lose; "không thắng HOẶC không hòa" = NOT(win AND tie) = universal set!
          if (/không\s+(?:thắng|thua)\s+hoặc\s+không\s+hòa|không\s+hòa\s+hoặc\s+[^.]*không\s+(?:thắng|thua)/.test(ct)) cand = unionSets(youWin, friendWin, tie);
          else if (/bạn của bạn\s+không\s+thắng\s+và\s+không\s+hòa|không\s+hòa\s+và\s+bạn của bạn\s+không\s+thắng/.test(ct)) cand = youWin;
          else if (/bạn\s+không\s+thắng\s+và\s+không\s+hòa|không\s+hòa\s+và\s+bạn\s+không\s+thắng/.test(ct)) cand = friendWin;
          else if (/bạn của bạn\s+không\s+thua\s+và\s+không\s+hòa|không\s+hòa\s+và\s+bạn của bạn\s+không\s+thua/.test(ct)) cand = friendWin;
          else if (/bạn\s+không\s+thua\s+và\s+không\s+hòa|không\s+hòa\s+và\s+bạn\s+không\s+thua/.test(ct)) cand = youWin;
          else if (/bạn của bạn\s+(?:thua\s+hoặc\s+hòa|hòa\s+hoặc\s+thua)/.test(ct)) cand = unionSets(youWin, tie);
          else if (/bạn\s+(?:thua\s+hoặc\s+hòa|hòa\s+hoặc\s+thua)/.test(ct)) cand = unionSets(friendWin, tie);
          else if (/bạn của bạn\s+(?:thắng\s+hoặc\s+hòa|hòa\s+hoặc\s+thắng)/.test(ct)) cand = unionSets(friendWin, tie);
          else if (/bạn\s+(?:thắng\s+hoặc\s+hòa|hòa\s+hoặc\s+thắng)/.test(ct)) cand = unionSets(youWin, tie);
          else if (/bạn của bạn\s+(?:thắng\s+hoặc\s+thua|thua\s+hoặc\s+thắng)|bạn\s+(?:thắng\s+hoặc\s+thua|thua\s+hoặc\s+thắng)/.test(ct)) cand = unionSets(youWin, friendWin);
          else if (/bạn của bạn\s+không\s+thua/.test(ct)) cand = unionSets(friendWin, tie);
          else if (/bạn\s+không\s+thua/.test(ct)) cand = unionSets(youWin, tie);
          else if (/bạn của bạn\s+không\s+thắng/.test(ct)) cand = unionSets(youWin, tie);
          else if (/bạn\s+không\s+thắng/.test(ct)) cand = unionSets(friendWin, tie);
          else if (/bạn của bạn\s+thua/.test(ct)) cand = youWin;
          else if (/bạn\s+thua/.test(ct)) cand = friendWin;
          else if (/bạn của bạn\s+thắng/.test(ct)) cand = friendWin;
          else if (/bạn\s+thắng/.test(ct)) cand = youWin;
          else if (/không\s+hòa/.test(ct)) cand = unionSets(youWin, friendWin);
          else if (/hòa/.test(ct)) cand = tie;
          if (cand && eqSet(cand, subIds)) matched.push(i);
        }
        if (matched.length > 0) {
          const steps = [
            `Phân loại ${totalOutcomes} kết quả trò chơi: Bạn thắng {${Array.from(youWin).join(',')}}, Bạn của bạn thắng {${Array.from(friendWin).join(',')}}, Hòa {${Array.from(tie).join(',')}}.`,
            `Tập con đã cho {${Array.from(subIds).sort((a, b) => a - b).join(', ')}} khớp chính xác với phương án: [${matched.map((i) => String.fromCharCode(65 + i)).join(', ')}].`
          ];
          return multipleSelect || matched.length > 1
            ? { ok: true, action: 'multi_radio', choiceIndices: matched, choiceIndex: matched[0], steps }
            : { ok: true, action: 'radio', choiceIndex: matched[0], steps };
        }
      }
    }

    // 8.1b Subsets of Sample Spaces (`describing-subsets-of-sample-spaces` — outcome table comparison)
    if (slug === 'describing-subsets-of-sample-spaces' ||
        (/không gian mẫu.*(?:bao gồm|được liệt kê)/i.test(lc) && /ai đúng/i.test(lc))) {
      // Extract all outcome tokens from sample space table (supports BOTH compact `NNNN` AND spaced `Đ Đ Đ Đ`!)
      const outcomes = [];
      for (const line of rawContent.split(/\r?\n/)) {
        if (!line.includes('|') || /^[\s|:-]+$/.test(line)) continue;
        for (const cell of line.split('|')) {
          const compact = cell.replace(/\s+/g, '').trim();
          if (/^[\p{L}\p{N}]{2,6}$/u.test(compact)) outcomes.push(compact.toUpperCase());
        }
      }
      if (outcomes.length >= 4 && choices.length >= 2) {
        // Parse two event clauses around "(sẽ) lớn hơn" / "nhỏ hơn" / "bằng (với)"
        const cmpM = rawContent.match(/cho rằng\s+xác suất\s+([\s\S]+?)\s+(?:sẽ\s+)?(lớn hơn|nhỏ hơn|bằng(?:\s+với)?)\s+xác suất\s+([\s\S]+?)\./i);
        if (cmpM) {
          // Detect letter mapping (e.g. "Đ đại diện cho một câu trả lời đúng và S đại diện cho một câu trả lời sai")
          const letterMap = [];
          for (const lm of rawContent.matchAll(/(?:^|[\s.,;])([\p{Lu}])\s+đại diện cho\s+([^.,;\n]+?)(?=\s+và\s+[\p{Lu}]\s+đại diện|[.,;\n]|$)/gu)) {
            const desc = lm[2].trim().toLowerCase();
            const shortDesc = desc.replace(/^(?:một\s+|quân\s+|lá\s+|viên\s+|quả\s+|mặt\s+|con\s+|bông\s+|chiếc\s+|câu\s+trả\s+lời\s+)+/, '').trim();
            letterMap.push({ ch: lm[1].toUpperCase(), desc, shortDesc });
          }
          const matchLettersIn = (text) => {
            const found = [];
            for (const l of letterMap) {
              if (text.includes(l.desc) || (l.shortDesc.length >= 2 && new RegExp(`(?:^|[^\\p{L}])${l.shortDesc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}])`, 'u').test(text))) {
                found.push(l.ch);
              }
            }
            return [...new Set(found)];
          };
          const extractPositions = (text, len, allowBareOrdinal = false) => {
            const pos = [];
            const pfx = allowBareOrdinal ? '(?:lần\\s*(?:chọn\\s*|lấy\\s*|tung\\s*|rút\\s*|quay\\s*|bốc\\s*|đọc\\s*)?)?' : 'lần\\s*(?:chọn\\s*|lấy\\s*|tung\\s*|rút\\s*|quay\\s*|bốc\\s*|đọc\\s*)?';
            if (new RegExp(`${pfx}(?:đầu tiên|đầu|thứ nhất|thứ\\s*1\\b)|đầu tiên`).test(text)) pos.push(0);
            if (new RegExp(`${pfx}(?:thứ hai|thứ nhì|thứ\\s*2\\b)`).test(text)) pos.push(1);
            if (new RegExp(`${pfx}(?:thứ ba|thứ\\s*3\\b)`).test(text)) pos.push(2);
            if (new RegExp(`${pfx}(?:thứ tư|thứ\\s*4\\b)`).test(text)) pos.push(3);
            if (new RegExp(`${pfx}(?:thứ năm|thứ\\s*5\\b)`).test(text)) pos.push(4);
            if (new RegExp(`${pfx}cuối(?: cùng)?`).test(text)) pos.push(len - 1);
            return [...new Set(pos)].filter((p) => p >= 0 && p < len);
          };
          const evalOutcomeEvent = (clause) => {
            const cl = clause.replace(/\*/g, '').toLowerCase().trim();
            const len = outcomes[0].length;
            const hasPosContext = /lần|vị trí|câu\s*thứ/.test(cl);
            // First check compound positional AND/OR constraints (e.g. "mặt ngửa trong lần tung thứ nhất và thứ hai")
            const allPos = extractPositions(cl, len, hasPosContext);
            if (allPos.length > 0) {
              const orBranches = cl.split(/\s+hoặc\s+/);
              const branchPreds = [];
              let lastCarried = [];
              let valid = true;
              for (const br of orBranches) {
                const andParts = br.split(/\s+và\s+/);
                const partPreds = [];
                let carried = lastCarried.slice();
                for (const part of andParts) {
                  let letters = matchLettersIn(part);
                  let posList = extractPositions(part, len, hasPosContext);
                  if (letters.length > 0) carried = letters;
                  else letters = carried;
                  if (posList.length === 0 && allPos.length === 1) posList = allPos;
                  if (letters.length === 0 || posList.length === 0) { valid = false; break; }
                  const isNeg = /không\s+(?:phải|lấy|ra|được|có|xuất hiện)/.test(part);
                  partPreds.push((o) => posList.every((p) => isNeg ? !letters.includes(o[p]) : letters.includes(o[p])));
                }
                if (!valid || partPreds.length === 0) { valid = false; break; }
                lastCarried = carried;
                branchPreds.push((o) => partPreds.every((fn) => fn(o)));
              }
              if (valid && branchPreds.length > 0) {
                return outcomes.filter((o) => branchPreds.some((fn) => fn(o))).length;
              }
            }
            const mentioned = matchLettersIn(cl);
            if (mentioned.length === 0) return -1;
            const wordNum = { 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'năm': 5 };
            const leastM = cl.match(/ít nhất\s*(\d+|một|hai|ba|bốn|năm)/);
            if (leastM) {
              const k = wordNum[leastM[1]] || parseInt(leastM[1], 10);
              return outcomes.filter((o) => o.split('').filter((c) => mentioned.includes(c)).length >= k).length;
            }
            const mostM = cl.match(/(?:nhiều nhất|tối đa|không quá)\s*(\d+|một|hai|ba|bốn|năm)/);
            if (mostM) {
              const k = wordNum[mostM[1]] || parseInt(mostM[1], 10);
              return outcomes.filter((o) => o.split('').filter((c) => mentioned.includes(c)).length <= k).length;
            }
            if (/không có|không xuất hiện|0\s+/.test(cl)) {
              return outcomes.filter((o) => mentioned.every((ch) => !o.includes(ch))).length;
            }
            if (/tất cả|cả\s*\$?(?:hai|ba|bốn|năm|5|4|3|2)\$?/.test(cl) && mentioned.length === 1) {
              return outcomes.filter((o) => o.split('').every((c) => c === mentioned[0])).length;
            }
            const exactM =
              cl.match(/(?:đúng|chính xác|chỉ có)\s*(\d+|một|hai|ba|bốn|năm)/) ||
              cl.match(/(?:đoán\s+(?:đúng|sai)|ra|được|có)\s*(\d+|một|hai|ba|bốn|năm)\s*(?:câu|mặt|viên|quả|lần)/);
            if (exactM && mentioned.length === 1) {
              const k = wordNum[exactM[1]] || parseInt(exactM[1], 10);
              return outcomes.filter((o) => o.split('').filter((c) => c === mentioned[0]).length === k).length;
            }
            return -1;
          };
          const c1 = evalOutcomeEvent(cmpM[1]);
          const c2 = evalOutcomeEvent(cmpM[3]);
          if (c1 >= 0 && c2 >= 0) {
            const claimOp = cmpM[2].toLowerCase().replace(/\s+với$/, '');
            const firstClaimTrue =
              (claimOp === 'lớn hơn' && c1 > c2) ||
              (claimOp === 'nhỏ hơn' && c1 < c2) ||
              (claimOp === 'bằng' && c1 === c2);
            // Find who made the claim ("Ánh cho rằng...")
            const speakerM = rawContent.match(/([A-ZÀ-Ỹ][a-zà-ỹ]+)\s+cho rằng/i);
            const speaker = speakerM ? speakerM[1].toLowerCase() : '';
            let idx = -1;
            if (speaker) {
              if (firstClaimTrue) idx = choices.findIndex((c) => String(c.content || '').toLowerCase().includes(speaker));
              else idx = choices.findIndex((c) => !String(c.content || '').toLowerCase().includes(speaker));
            }
            if (idx !== -1) {
              return {
                ok: true, action: 'radio', choiceIndex: idx,
                steps: [
                  `Không gian mẫu có $|\\Omega| = ${outcomes.length}$ kết quả đồng khả năng.`,
                  `Đếm số kết quả thuận lợi: $n(E_1) = ${c1}$ ($P = \\frac{${c1}}{${outcomes.length}}$), $n(E_2) = ${c2}$ ($P = \\frac{${c2}}{${outcomes.length}}$).`,
                  `So sánh hai xác suất → ${choices[idx].content}`
                ]
              };
            }
          }
        }
      }
    }

    // 8.2 Two-Way Table, Venn Diagram & Prose Percentages: Mutually Exclusive + P(A U B) (`two-way-tables-venn-diagrams-probability`)
    if (slug === 'two-way-tables-venn-diagrams-probability' || /biến cố xung khắc/i.test(lc)) {
      const radioYesNo = (isYes) =>
        choices.findIndex((c) => isYes ? /^\s*có(?![a-zA-ZÀ-ỹ])|yes/i.test(c.content || '') : /^\s*không(?![a-zA-ZÀ-ỹ])|no/i.test(c.content || ''));
      const hasNumBox = /\[\[☃\s*(?:numeric-input|input-number)/.test(rawContent) || (info.inputCount || 0) >= 1;
      const emitMutExPlan = (isMutEx, unionFrac, steps) => {
        const unionStr = unionFrac.toTerminatingDecimalOrFraction(4);
        const rIdx = radioYesNo(isMutEx);
        if (choices.length >= 2 && hasNumBox && rIdx >= 0) {
          return { ok: true, action: 'multi_widget', inputs: [unionStr], choiceIndex: rIdx, steps };
        }
        if (widgetType === 'radio' && rIdx >= 0) {
          return { ok: true, action: 'radio', choiceIndex: rIdx, steps };
        }
        return { ok: true, action: 'input', latex: unionFrac.toLatex(), plainNumeric: unionStr, keystrokes: buildKeystrokes(unionStr), steps };
      };

      // 8.2a Geometric Graphie Venn Diagram (2-circle & 3-circle, overlapping or disjoint, percent or count!)
      const venn = (info.graphieData && info.graphieData.venn) ||
        (Array.isArray(info.vectorGraphs) && info.vectorGraphs.find((vg) => vg && vg.venn)?.venn) || null;
      const translateVennEnVi = (s) => {
        const t = plainProse(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
        return t
          .replace(/\bnhuộm tóc vĩnh viễn\b|\bnhuộm vĩnh viễn\b|\bvĩnh viễn\b/g, 'permanent')
          .replace(/\bnhuộm tóc\b|\bnhuộm\b/g, 'dye')
          .replace(/\bcắt tóc\b|\bhớt tóc\b/g, 'haircut')
          .replace(/\bkhô\b/g, 'dry')
          .replace(/\bmàu\b/g, 'color');
      };
      if (venn && Array.isArray(venn.circles) && venn.circles.length >= 2 && Array.isArray(venn.regions) && venn.regions.length >= 2) {
        const evM = rawContent.match(/biến cố\s*["“]([^"”]+)["”]\s*và\s*["“]([^"”]+)["”]/i);
        const normVennText = (s) => translateVennEnVi(s);
        const scoreVennCircle = (circle, evRaw) => {
          const ev = normVennText(evRaw);
          const lbl = normVennText(circle.domLabel || circle.label || '');
          if (!ev || !lbl) return 0;
          if (lbl === ev) return 100;
          const stripGen = (s) => s.replace(/\b(?:tóc|món|dịch vụ|ăn|uống|mua|chọn|yêu cầu|có)\b/g, '').replace(/\s+/g, ' ').trim();
          const sLbl = stripGen(lbl), sEv = stripGen(ev);
          if (sLbl && sLbl === sEv) return 95;
          const wL = lbl.split(' ').filter(Boolean);
          const wE = ev.split(' ').filter(Boolean);
          const common = wL.filter((w) => wE.includes(w)).length;
          if (common === 0) return 0;
          // Jaccard-like score penalizes extra words ("nhuộm" scores 100 on "nhuộm", only 33 on "nhuộm vĩnh viễn")
          return Math.round((80 * common) / Math.max(wL.length, wE.length));
        };
        let iA = -1, iB = -1;
        if (evM) {
          const sA = venn.circles.map((c, idx) => ({ idx, sc: scoreVennCircle(c, evM[1]) })).sort((x, y) => y.sc - x.sc);
          const sB = venn.circles.map((c, idx) => ({ idx, sc: scoreVennCircle(c, evM[2]) })).sort((x, y) => y.sc - x.sc);
          if (sA[0]?.sc > 0 && sB[0]?.sc > 0) {
            if (sA[0].idx !== sB[0].idx) { iA = sA[0].idx; iB = sB[0].idx; }
            else if (sA[0].sc >= sB[0].sc && sB[1]?.sc > 0) { iA = sA[0].idx; iB = sB[1].idx; }
            else if (sA[1]?.sc > 0) { iA = sA[1].idx; iB = sB[0].idx; }
          }
        }
        // Fallback for 2-circle Venn when DOM labels are absent (symmetric for A U B and A ∩ B)
        if ((iA === -1 || iB === -1) && venn.circles.length === 2) {
          iA = 0; iB = 1;
        }
        if (iA !== -1 && iB !== -1 && iA !== iB) {
          const nAB = venn.regions.filter((r) => r.circles.includes(iA) && r.circles.includes(iB)).reduce((s, r) => s + r.val, 0);
          const nA = venn.regions.filter((r) => r.circles.includes(iA)).reduce((s, r) => s + r.val, 0);
          const nB = venn.regions.filter((r) => r.circles.includes(iB)).reduce((s, r) => s + r.val, 0);
          const nUnion = venn.regions.filter((r) => r.circles.includes(iA) || r.circles.includes(iB)).reduce((s, r) => s + r.val, 0);
          const denom = venn.isPercent ? 100 : venn.total;
          const pctValid = !venn.isPercent || Math.abs(venn.total - 100) <= 1.5;
          if (denom > 0 && pctValid && nUnion >= 0 && nUnion <= denom + 1e-6) {
            const isMutEx = Math.abs(nAB) < 1e-9;
            const unionFrac = floatToFracT11(nUnion / denom, 100000, 1e-10);
            if (unionFrac) {
              const unit = venn.isPercent ? '%' : '';
              return emitMutExPlan(isMutEx, unionFrac, [
                `Từ biểu đồ Venn (${venn.circles.length} vòng tròn): $A=${nA}${unit}$, $B=${nB}${unit}$, $A\\cap B=${nAB}${unit}$.`,
                isMutEx ? 'Vì phần giao bằng $0$ nên hai biến cố **xung khắc** (Chọn Có).' : `Vì phần giao bằng $${nAB}${unit} > 0$ nên hai biến cố **không xung khắc** (Chọn Không).`,
                `$P(A\\cup B)=\\frac{${nUnion}}{${denom}}=${unionFrac.toTerminatingDecimalOrFraction(4)}$.`
              ]);
            }
          }
        }
      }

      // 8.2a1 Venn Diagram Alt-Text Percentage Parser (e.g. `A Venn Diagram has 3 overlapping groups: Dye, 5%; ...`)
      const vennAltStr = [...(info.graphAlts || []), rawContent].join(' ');
      if (/venn diagram has \d+.*groups?:/i.test(vennAltStr)) {
        const evMAlt = rawContent.match(/biến cố\s*["“]([^"”]+)["”]\s*và\s*["“]([^"”]+)["”]/i);
        const groupsM = vennAltStr.match(/groups?:\s*([^.]+)\./i);
        if (evMAlt && groupsM) {
          const singleRegs = [];
          for (const part of groupsM[1].split(/;|,\s*and\s+/i)) {
            const m = part.trim().replace(/^and\s+/i, '').match(/^([^,]+?),\s*(\d+(?:\.\d+)?)\s*%$/);
            if (m) singleRegs.push({ groups: [m[1].trim().toLowerCase()], val: Number(m[2]) });
          }
          const overlaps = [];
          for (const om of vennAltStr.matchAll(/overlapping area shared by\s+(?:both\s+|all\s+)?([^.]+?)\s+is\s+(\d+(?:\.\d+)?)\s*%/gi)) {
            const gs = om[1].replace(/\band\b/gi, ',').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
            overlaps.push({ groups: gs, val: Number(om[2]) });
          }
          const allRegs = [...singleRegs, ...overlaps];
          const groupNames = [...new Set(singleRegs.map((r) => r.groups[0]))];
          const findG = (evRaw) => {
            const evEn = translateVennEnVi(evRaw);
            return groupNames.find((gn) => evEn === gn || evEn.split(' ').includes(gn) || gn.split(' ').every((w) => evEn.includes(w)));
          };
          const gA = findG(evMAlt[1]);
          const gB = findG(evMAlt[2]);
          if (gA && gB && gA !== gB) {
            const nAB = allRegs.filter((r) => r.groups.includes(gA) && r.groups.includes(gB)).reduce((s, r) => s + r.val, 0);
            const nUnion = allRegs.filter((r) => r.groups.includes(gA) || r.groups.includes(gB)).reduce((s, r) => s + r.val, 0);
            const unionFrac = floatToFracT11(nUnion / 100, 100000, 1e-10);
            if (unionFrac && nUnion >= 0 && nUnion <= 100.1) {
              const isMutEx = Math.abs(nAB) < 1e-9;
              return emitMutExPlan(isMutEx, unionFrac, [
                `Từ mô tả biểu đồ Venn: giao của "${gA}" và "${gB}" là $${nAB}\\%$, hợp là $${nUnion}\\%$.`,
                isMutEx ? 'Vì phần giao $= 0\\%$ → hai biến cố **xung khắc** (Chọn Có).' : 'Phần giao $> 0\\%$ → **không xung khắc** (Chọn Không).',
                `$P(A\\cup B)=${nUnion}/100=${unionFrac.toTerminatingDecimalOrFraction(4)}$.`
              ]);
            }
          }
        }
      }

      // 8.2a2 Prose Probabilities (Percent OR Decimal OR Fraction — overlapping OR mutually exclusive!)
      const percentEvents = rawContent.match(/biến cố\s*["“]([^"”]+)["”]\s*và\s*["“]([^"”]+)["”]/i);
      const storyEnd = norm.search(/\*\*Hỏi|Hỏi hai biến cố/i);
      const storyPart = storyEnd > 0 ? norm.slice(0, storyEnd) : norm;
      const probTokRe = /\$?(\d+(?:[.,]\d+)?)\s*\\?%\$?|\$?(0[.,]\d+|\\frac\{\d+\}\{\d+\})\$?/g;
      const storyProbs = Array.from(storyPart.matchAll(probTokRe));
      if (percentEvents && storyProbs.length >= 2 && !/\|/.test(rawContent) && !venn) {
        const parseStoryProb = (m) => {
          if (m[1] !== undefined) return Number(m[1].replace(',', '.')) / 100;
          return evalExprT11(m[2].replace(',', '.'), {});
        };
        const cleanEv = (s) => plainProse(s).replace(/^(?:đã\s+)?(?:uống|chọn(?:\s*vở)?|thích|nuôi|có|mua|tin|yêu cầu|đăng ký)\s+/, '').trim();
        const fullA = plainProse(percentEvents[1]), fullB = plainProse(percentEvents[2]);
        const keyA = cleanEv(percentEvents[1]), keyB = cleanEv(percentEvents[2]);
        const wordsA = fullA.split(' '), wordsB = fullB.split(' ');
        const uniqA = wordsA.filter((w) => !wordsB.includes(w)).join(' ');
        const uniqB = wordsB.filter((w) => !wordsA.includes(w)).join(' ');
        const hasEvent = (cl, full, key, uniq) =>
          (full && cl.includes(full)) || (key && cl.includes(key)) || (uniq.length >= 2 && cl.includes(uniq));
        // Split story into atomic clauses containing 1 probability each (handles sentences, semicolons, "và <pct>", ", xác suất ...")
        const rawSegments = storyPart
          .split(/(?<!\d)\.(?!\d)|[;\n]+|,\s*(?=xác suất\b|\$?\d+(?:[.,]\d+)?\s*\\?%)/i)
          .map((s) => s.trim())
          .filter(Boolean);
        const clauses = [];
        for (const seg of rawSegments) {
          const sub = seg.split(/\s+và\s+(?=\$?\d+(?:[.,]\d+)?\s*\\?%|xác suất\b)/i);
          for (const c of sub) {
            const ms = Array.from(c.matchAll(probTokRe));
            if (ms.length === 1) clauses.push({ raw: c, val: parseStoryProb(ms[0]) });
          }
        }
        if (clauses.length >= 2 && keyA && keyB) {
          let pa = null, pb = null, pab = null;
          let otherSum = 0;
          let hasAnyOverlapCue = false;
          for (const item of clauses) {
            if (!Number.isFinite(item.val) || item.val < 0 || item.val > 1 + 1e-9) continue;
            const cl = plainProse(item.raw);
            const isBothPhrase = /cả hai|cả\s*2|đồng thời|cùng lúc/.test(cl);
            const hasA = hasEvent(cl, fullA, keyA, uniqA);
            const hasB = hasEvent(cl, fullB, keyB, uniqB);
            if (isBothPhrase || (hasA && hasB)) {
              pab = item.val;
              hasAnyOverlapCue = true;
            } else if (hasA && pa === null) {
              pa = item.val;
            } else if (hasB && pb === null) {
              pb = item.val;
            } else {
              otherSum += item.val;
            }
          }
          // Case 1: Explicit 3-value overlapping prose (pa, pb, pab)
          if (pa !== null && pb !== null && pab !== null &&
              pab <= Math.min(pa, pb) + 1e-9 && pa + pb - pab <= 1 + 1e-9) {
            const union = floatToFracT11(pa + pb - pab, 100000, 1e-10);
            if (union) {
              return emitMutExPlan(Math.abs(pab) < 1e-9, union, [
                `Phần giao $P(A\\cap B)=${roundHalfUpNumber(pab, 4)}$ nên hai biến cố ${pab > 1e-9 ? 'không xung khắc' : 'xung khắc'}.`,
                `$P(A\\cup B)=${roundHalfUpNumber(pa, 4)}+${roundHalfUpNumber(pb, 4)}-${roundHalfUpNumber(pab, 4)}=${union.toTerminatingDecimalOrFraction(4)}$.`
              ]);
            }
          }
          // Case 2: Disjoint category probabilities (no overlap given, mutually exclusive categories, sum <= 1)
          const hasDisjointCue = /chỉ được chọn (?:một|1)|không thể cùng|chiếm phần lớn|duy nhất|mỗi .* chỉ (?:có|chọn|được) (?:một|1)|màu sơn|nhóm máu/i.test(lc) ||
            (clauses.length >= 2 && /xác suất để .* là/.test(lc));
          if (pa !== null && pb !== null && pab === null && !hasAnyOverlapCue && hasDisjointCue &&
              pa + pb + otherSum <= 1 + 1e-6 && pa + pb <= 1 + 1e-6) {
            const union = floatToFracT11(pa + pb, 100000, 1e-10);
            if (union) {
              return emitMutExPlan(true, union, [
                `Hai biến cố không thể đồng thời xảy ra nên là hai biến cố **xung khắc** (Chọn Có).`,
                `$P(A\\cup B)=P(A)+P(B)=${roundHalfUpNumber(pa, 4)}+${roundHalfUpNumber(pb, 4)}=${union.toTerminatingDecimalOrFraction(4)}$.`
              ]);
            }
          }
        }
      }

      // 8.2b Venn Diagram 3-Group Alt-Text Variant (`x51053f1d62e46841`)
      const vennAltM = rawContent.match(/!\[([^\]]*Venn Diagram[^\]]*)\]/i);
      if (vennAltM) {
        const alt = vennAltM[1];
        const totalM = norm.match(/\$(\d+)\$/);
        // Parse 3 exclusive group counts: "Sunroof, 13; 2 Doors, 14; and 4 Doors, 25."
        const grpOnly = {};
        const grpsM = alt.match(/3 overlapping groups:\s*([^.]+)\./i);
        if (grpsM) {
          for (const part of grpsM[1].split(/;\s*(?:and\s+)?/i)) {
            const pm = part.trim().match(/^(.+?),\s*(\d+)$/);
            if (pm) grpOnly[pm[1].trim().toLowerCase()] = Number(pm[2]);
          }
        }
        // Parse pairwise overlaps: "shared by both A and B is N"
        const pairOv = [];
        for (const om of alt.matchAll(/shared by both\s+(.+?)\s+and\s+(.+?)\s+is\s+(\d+)/gi)) {
          pairOv.push({ a: om[1].trim().toLowerCase(), b: om[2].trim().toLowerCase(), n: Number(om[3]) });
        }
        const all3M = alt.match(/shared by all 3 groups is\s+(\d+)/i);
        const noneM = alt.match(/not included in any group is identified as\s+(\d+)/i);
        const all3 = all3M ? Number(all3M[1]) : 0;
        const noneN = noneM ? Number(noneM[1]) : 0;
        const computedTotal = Object.values(grpOnly).reduce((s, v) => s + v, 0) + pairOv.reduce((s, p) => s + p.n, 0) + all3 + noneN;
        const N = totalM ? Number(totalM[1]) : computedTotal;

        const evM = rawContent.match(/biến cố\s*"([^"]+)"\s*và\s*"([^"]+)"/i);
        if (evM && N > 0 && Object.keys(grpOnly).length >= 2) {
          const mapViToVennKey = (viRaw) => {
            const vi = viRaw.replace(/\$/g, '').toLowerCase().trim();
            const keys = Object.keys(grpOnly);
            // Match shared numbers first (e.g. "2 cửa" -> "2 doors", "4 cửa" -> "4 doors")
            const numM = vi.match(/\d+/);
            if (numM) {
              const hit = keys.find((k) => k.includes(numM[0]));
              if (hit) return hit;
            }
            if (/cửa sổ trời|sunroof/.test(vi)) return keys.find((k) => /sunroof/.test(k)) || null;
            return keys.find((k) => k.includes(vi) || vi.includes(k)) || null;
          };
          const kA = mapViToVennKey(evM[1]);
          const kB = mapViToVennKey(evM[2]);
          if (kA && kB && kA !== kB) {
            const getPair = (x, y) => {
              const p = pairOv.find((o) => (o.a === x && o.b === y) || (o.a === y && o.b === x));
              return p ? p.n : 0;
            };
            const otherKeys = Object.keys(grpOnly).filter((k) => k !== kA && k !== kB);
            const kC = otherKeys[0] || '';
            const nA = grpOnly[kA] + getPair(kA, kB) + (kC ? getPair(kA, kC) : 0) + all3;
            const nB = grpOnly[kB] + getPair(kA, kB) + (kC ? getPair(kB, kC) : 0) + all3;
            const inter = getPair(kA, kB) + all3;
            const isMutEx = inter === 0;
            const unionFrac = new F(nA + nB - inter, N);
            const unionStr = unionFrac.toTerminatingDecimalOrFraction(4);
            const rIdx = radioYesNo(isMutEx);
            const steps = [
              `Từ biểu đồ Venn ($N = ${N}$): $n(A) = ${nA}$, $n(B) = ${nB}$, $n(A \\cap B) = ${inter}$.`,
              isMutEx ? 'Vì $n(A \\cap B) = 0$ nên hai biến cố **xung khắc** (Chọn Có).' : 'Hai biến cố có phần giao khác $0$ nên **không xung khắc** (Chọn Không).',
              `$P(A \\cup B) = \\frac{${nA} + ${nB} - ${inter}}{${N}} = ${unionStr}$.`
            ];
            if (choices.length >= 2 && /\[\[☃\s*(?:numeric-input|input-number)/.test(rawContent)) {
              return { ok: true, action: 'multi_widget', inputs: [unionStr], choiceIndex: rIdx, steps };
            }
            if (widgetType === 'radio' && rIdx !== -1) return { ok: true, action: 'radio', choiceIndex: rIdx, steps };
            return { ok: true, action: 'input', latex: unionFrac.toLatex(), plainNumeric: unionStr, keystrokes: buildKeystrokes(unionStr), steps };
          }
        }
      }

      // 8.2c Prose Percentage Disjoint Events (`Mỗi người chỉ được chọn một... 35% chọn A, 57% chọn B`)
      if (!/\|/.test(rawContent) && /mỗi (?:người|thành viên|học sinh|bạn) chỉ được chọn (?:một|1)|xung khắc/i.test(lc)) {
        const pctMatches = Array.from(norm.matchAll(/\$?(\d+(?:[.,]\d+)?)\s*\\%\s*([^.,;\n]+)/g));
        const evM = rawContent.match(/biến cố\s*"([^"]+)"\s*và\s*"([^"]+)"/i);
        if (pctMatches.length >= 2 && evM) {
          const cleanEv = (s) => s.replace(/\*/g, '').replace(/^(?:chọn\s*(?:vở\s*)?)/i, '').trim().toLowerCase();
          const eA = cleanEv(evM[1]);
          const eB = cleanEv(evM[2]);
          const findPct = (ev) => {
            const hit = pctMatches.find((m) => m[2].replace(/\*/g, '').toLowerCase().includes(ev));
            return hit ? Number(hit[1].replace(',', '.')) : NaN;
          };
          const pA = findPct(eA);
          const pB = findPct(eB);
          if (Number.isFinite(pA) && Number.isFinite(pB) && pA >= 0 && pB >= 0 && pA + pB <= 100 &&
              /chỉ được chọn (?:một|1)|không thể cùng/i.test(lc)) {
            const isMutEx = /chỉ được chọn (?:một|1)|không thể cùng/i.test(lc);
            const unionFrac = floatToFracT11((pA + pB) / 100);
            const unionStr = unionFrac.toTerminatingDecimalOrFraction(4);
            const rIdx = radioYesNo(isMutEx);
            const steps = [
              `Mỗi người chỉ được chọn một phương án nên hai biến cố là **xung khắc** (Chọn Có).`,
              `$P(A \\cup B) = P(A) + P(B) = ${pA}\\% + ${pB}\\% = ${pA + pB}\\% = ${unionStr}$.`
            ];
            if (choices.length >= 2 && /\[\[☃\s*(?:numeric-input|input-number)/.test(rawContent)) {
              return { ok: true, action: 'multi_widget', inputs: [unionStr], choiceIndex: rIdx, steps };
            }
          }
        }
      }
      // Parse 2-way Markdown table
      const rows = [];
      for (const line of rawContent.split(/\r?\n/)) {
        if (!line.includes('|') || /^[\s|:-]+$/.test(line)) continue;
        rows.push(line.split('|').map((c) => c.replace(/\*\*/g, '').replace(/\$/g, '').trim()));
      }
      if (rows.length >= 3) {
        const headers = rows[0];
        const colLabels = headers.slice(1, headers.length - 1).map((h) => h.toLowerCase());
        const dataRows = rows.slice(1).filter((r) => !/tổng|total/i.test(r[0]));
        const totalRow = rows.find((r) => /tổng|total/i.test(r[0]));
        const rowLabels = dataRows.map((r) => r[0].toLowerCase());
        const matrix = dataRows.map((r) => r.slice(1).map((c) => Number(c)));
        const grandTotal = totalRow
          ? Number(totalRow[totalRow.length - 1])
          : matrix.reduce((s, r) => s + r[r.length - 1], 0);

        // Extract the two quoted event names: "A" và "B"
        const evM = rawContent.match(/biến cố\s*"([^"]+)"\s*và\s*"([^"]+)"/i);
        if (evM && grandTotal > 0) {
          const evA = evM[1].trim().toLowerCase();
          const evB = evM[2].trim().toLowerCase();
          const findLabel = (ev) => {
            // 1. Exact match FIRST (prevents "không thích đọc sách" from matching "thích đọc sách"!)
            let ri = rowLabels.findIndex((rl) => rl === ev);
            if (ri !== -1) return { axis: 'row', idx: ri, count: matrix[ri][matrix[ri].length - 1] };
            let ci = colLabels.findIndex((cl) => cl === ev);
            if (ci !== -1) {
              const colSum = totalRow ? Number(totalRow[ci + 1]) : matrix.reduce((s, r) => s + r[ci], 0);
              return { axis: 'col', idx: ci, count: colSum };
            }
            // 2. Substring fallback ONLY when negation prefix ("không ") matches!
            const evNeg = /^không\b/.test(ev);
            ri = rowLabels.findIndex((rl) => (/^không\b/.test(rl) === evNeg) && (rl.includes(ev) || ev.includes(rl)));
            if (ri !== -1) return { axis: 'row', idx: ri, count: matrix[ri][matrix[ri].length - 1] };
            ci = colLabels.findIndex((cl) => (/^không\b/.test(cl) === evNeg) && (cl.includes(ev) || ev.includes(cl)));
            if (ci !== -1) {
              const colSum = totalRow ? Number(totalRow[ci + 1]) : matrix.reduce((s, r) => s + r[ci], 0);
              return { axis: 'col', idx: ci, count: colSum };
            }
            return null;
          };
          const aLoc = findLabel(evA);
          const bLoc = findLabel(evB);
          if (aLoc && bLoc) {
            let inter = 0;
            if (aLoc.axis === bLoc.axis) {
              inter = aLoc.idx === bLoc.idx ? aLoc.count : 0;
            } else {
              const rIdx = aLoc.axis === 'row' ? aLoc.idx : bLoc.idx;
              const cIdx = aLoc.axis === 'col' ? aLoc.idx : bLoc.idx;
              inter = matrix[rIdx][cIdx];
            }
            const isMutEx = inter === 0;
            const unionFrac = new F(Math.round(aLoc.count + bLoc.count - inter), Math.round(grandTotal));
            const unionStr = unionFrac.toTerminatingDecimalOrFraction(4);
            const radioIdx = choices.findIndex((c) => isMutEx ? /^\s*có(?![a-zA-ZÀ-ỹ])|yes/i.test(c.content || '') : /^\s*không(?![a-zA-ZÀ-ỹ])|no/i.test(c.content || ''));
            const steps = [
              `Từ bảng hai chiều ($N = ${grandTotal}$): $n(A) = ${aLoc.count}$, $n(B) = ${bLoc.count}$, $n(A \\cap B) = ${inter}$.`,
              isMutEx ? 'Vì $A \\cap B = \\emptyset$ nên hai biến cố **xung khắc** (Chọn Có).' : `Vì $n(A \\cap B) = ${inter} > 0$ nên hai biến cố **không xung khắc** (Chọn Không).`,
              `$P(A \\cup B) = \\frac{${aLoc.count} + ${bLoc.count} - ${inter}}{${grandTotal}} = ${unionStr}$.`
            ];
            if (choices.length >= 2 && /\[\[☃\s*(?:numeric-input|input-number)/.test(rawContent)) {
              return {
                ok: true,
                action: 'multi_widget',
                inputs: [unionStr],
                choiceIndex: radioIdx,
                steps
              };
            }
            if (widgetType === 'radio' && radioIdx !== -1) {
              return { ok: true, action: 'radio', choiceIndex: radioIdx, steps };
            }
            return { ok: true, action: 'input', latex: unionFrac.toLatex(), plainNumeric: unionStr, keystrokes: buildKeystrokes(unionStr), steps };
          }
        }
      }
    }

    // 8.3 Addition Rule (`adding-probability`)
    if (slug === 'adding-probability' || /p\s*\(\s*[a-z]\s*\\(?:cup|cap)\s*[a-z]\)|công thức cộng xác suất/i.test(lc) ||
        (probabilityQuestion && /gọi\s*\$?[a-z]\$?\s*là biến cố|nuôi cả|thích cả/i.test(lc))) {
      // Variant A: 4-input inclusion-exclusion word problem (N total, nA, nB, nAB -> P(A), P(B), P(A∩B), P(A∪B))
      const inputCount = Math.max(info.inputCount || 0, (rawContent.match(/\[\[☃\s*(?:input-number|numeric-input)/g) || []).length);
      if (inputCount >= 4) {
        // Strip non-count identifiers like "lớp $10$", "khối $11$", "năm $2024$" before extracting counts!
        const countZoneRaw = /trong số/i.test(norm) ? norm.slice(norm.search(/trong số/i)) : norm;
        const cleanForCounts = countZoneRaw.replace(/(?:lớp|khối|năm|tháng|tuần|ngày|nhóm|đội|trường|bài|câu)\s*\$?\d+\$?/gi, '');
        const nums = Array.from(cleanForCounts.matchAll(/\$(\d+)\$/g)).map((m) => parseInt(m[1], 10));
        // Only the introductory total can repeat. Equal n(A), n(B), n(A∩B) are meaningful data.
        const uniq = nums.slice();
        if (uniq.length >= 5 && uniq[0] === uniq[1] && /trong số/i.test(lc)) uniq.splice(1, 1);
        if (uniq.length >= 4 && uniq[0] > 0 && uniq[0] >= uniq[1] && uniq[0] >= uniq[2] &&
            uniq[3] <= Math.min(uniq[1], uniq[2]) && uniq[1] + uniq[2] - uniq[3] <= uniq[0]) {
          const [N, nA, nB, nAB] = uniq;
          const fA = new F(nA, N), fB = new F(nB, N), fAB = new F(nAB, N), fUnion = new F(nA + nB - nAB, N);
          const vals = [fA, fB, fAB, fUnion].map((f) => f.toTerminatingDecimalOrFraction(4));
          return {
            ok: true,
            action: 'multi_widget',
            inputs: vals,
            steps: [
              `Tổng $N = ${N}$, $n(A) = ${nA}$, $n(B) = ${nB}$, $n(A \\cap B) = ${nAB}$.`,
              `$P(A) = ${vals[0]}$, $P(B) = ${vals[1]}$, $P(A \\cap B) = ${vals[2]}$.`,
              `$P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = ${vals[3]}$.`
            ]
          };
        }
      }

      // Variant B: Two dice (e.g. 6-sided + 4-sided, or two 6-sided)
      if (/xúc xắc/i.test(lc)) {
        const wordFaces = { 'bốn': 4, '4': 4, 'sáu': 6, '6': 6, 'tám': 8, '8': 8, 'mười': 10, '10': 10, 'mười hai': 12, '12': 12 };
        const faceMatches = Array.from(lc.matchAll(/(?:xúc xắc|mặt)\s*(bốn|sáu|tám|mười hai|mười|4|6|8|10|12)\s*mặt/gi));
        let d1 = 6, d2 = 6;
        if (faceMatches.length >= 2) {
          d1 = wordFaces[faceMatches[0][1]] || 6;
          d2 = wordFaces[faceMatches[1][1]] || 6;
        } else if (/hai con xúc xắc/i.test(lc)) {
          d1 = 6; d2 = 6;
        }

        const buildDicePred = (clause) => {
          const cl = clause.toLowerCase().replace(/\$/g, '');
          const numberText = cl.replace(/thứ\s*(?:nhất|hai|nhì|[12])|(?:\d+|bốn|sáu|tám|mười hai|mười)\s*mặt/g, '');
          const numM = numberText.match(/\d+/);
          const k = numM ? parseInt(numM[0], 10) : NaN;
          if (/tổng số chấm|tổng.*chấm|tổng bằng/.test(cl)) {
            if (/nhỏ hơn hoặc bằng|không quá|tối đa/.test(cl)) return (i, j) => i + j <= k;
            if (/lớn hơn hoặc bằng|ít nhất/.test(cl)) return (i, j) => i + j >= k;
            if (/nhỏ hơn/.test(cl)) return (i, j) => i + j < k;
            if (/lớn hơn/.test(cl)) return (i, j) => i + j > k;
            if (/chẵn/.test(cl)) return (i, j) => (i + j) % 2 === 0;
            if (/lẻ/.test(cl)) return (i, j) => (i + j) % 2 === 1;
            return (i, j) => i + j === k;
          }
          if (/cùng số chấm|giống nhau|bằng nhau/.test(cl)) return (i, j) => i === j;
          // Which die?
          const isD2 = /thứ\s*(?:hai|nhì|2)/.test(cl) || ((d1 !== d2) && new RegExp(`(?:${d2}|${d2 === 4 ? 'bốn' : d2 === 8 ? 'tám' : 'sáu'})\\s*mặt`).test(cl));
          const pick = (i, j) => (isD2 ? j : i);
          if (/chẵn/.test(cl)) return (i, j) => pick(i, j) % 2 === 0;
          if (/lẻ/.test(cl)) return (i, j) => pick(i, j) % 2 === 1;
          if (/nhỏ hơn hoặc bằng/.test(cl)) return (i, j) => pick(i, j) <= k;
          if (/lớn hơn hoặc bằng/.test(cl)) return (i, j) => pick(i, j) >= k;
          if (/nhỏ hơn/.test(cl)) return (i, j) => pick(i, j) < k;
          if (/lớn hơn/.test(cl)) return (i, j) => pick(i, j) > k;
          if (Number.isFinite(k)) return (i, j) => pick(i, j) === k;
          return null;
        };

        const abM = rawContent.match(/Gọi\s*\$?[A-Z]\$?\s*là biến cố\s*([\s\S]+?)\s*và\s*\$?[A-Z]\$?\s*là biến cố\s*([\s\S]+?)\./i);
        if (abM) {
          const pA = buildDicePred(abM[1]);
          const pB = buildDicePred(abM[2]);
          if (pA && pB) {
            let cntA = 0, cntB = 0, cntInter = 0, cntUnion = 0;
            const total = d1 * d2;
            for (let i = 1; i <= d1; i++) {
              for (let j = 1; j <= d2; j++) {
                const a = pA(i, j), b = pB(i, j);
                if (a) cntA++;
                if (b) cntB++;
                if (a && b) cntInter++;
                if (a || b) cntUnion++;
              }
            }
            const parenExplDice = norm.match(/P\s*\([^)]*(?:\\cup|\\cap)[^)]*\)\s*\$?\s*\(([^)]+)\)/i);
            const hasUnionParen = parenExplDice && /\bhoặc\b/i.test(parenExplDice[1]) && !/\bvà\b/i.test(parenExplDice[1]);
            const wantIntersection = !hasUnionParen && /P\s*\([^)]*(?:\\cap|∩)/i.test(norm) && !/P\s*\([^)]*(?:\\cup|∪)/i.test(norm);
            const frac = new F(wantIntersection ? cntInter : cntUnion, total);
            const steps = [
              `Không gian mẫu có $|\\Omega| = ${d1} \\times ${d2} = ${total}$ kết quả.`,
              `$n(A) = ${cntA}$, $n(B) = ${cntB}$, $n(A \\cap B) = ${cntInter} \\implies n(A \\cup B) = ${cntUnion}$.`,
              `$P(A \\cup B) = \\frac{${cntUnion}}{${total}} = ${frac.toPlainFraction()}$.`
            ];
            return buildAnswerPlan(frac.toNumber(), { widgetType, choices, steps });
          }
        }
      }
      // Variant B2: Standard 52-card deck (4 suits × 13 ranks — exact 52-card enumeration!)
      if (/bộ bài.*52\s*lá|52\s*lá bài/i.test(norm.replace(/\$/g, ''))) {
        const deck = [];
        const suits = [
          { name: 'cơ', color: 'đỏ' },
          { name: 'rô', color: 'đỏ' },
          { name: 'tép', color: 'đen' },
          { name: 'bích', color: 'đen' }
        ];
        const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        for (const s of suits) {
          for (const r of ranks) {
            const num = /^\d+$/.test(r) ? Number(r) : null;
            deck.push({ suit: s.name, color: s.color, rank: r, num, isFace: r === 'J' || r === 'Q' || r === 'K' });
          }
        }
        const buildCardPred = (clause) => {
          const cl = plainProse(clause);
          const checks = [];
          if (/(?<![a-zà-ỹ])cơ(?![a-zà-ỹ])/.test(cl)) checks.push((c) => c.suit === 'cơ');
          else if (/(?<![a-zà-ỹ])rô(?![a-zà-ỹ])/.test(cl)) checks.push((c) => c.suit === 'rô');
          else if (/(?<![a-zà-ỹ])(?:tép|chuồn|nhép)(?![a-zà-ỹ])/.test(cl)) checks.push((c) => c.suit === 'tép');
          else if (/(?<![a-zà-ỹ])bích(?![a-zà-ỹ])/.test(cl)) checks.push((c) => c.suit === 'bích');
          if (/màu đỏ|(?<![a-zà-ỹ])đỏ(?![a-zà-ỹ])/.test(cl)) checks.push((c) => c.color === 'đỏ');
          else if (/màu đen|(?<![a-zà-ỹ])đen(?![a-zà-ỹ])/.test(cl)) checks.push((c) => c.color === 'đen');
          if (/lá hình|quân hình|mặt người|hình người|face card/.test(cl)) {
            checks.push((c) => c.isFace);
          } else {
            const rankHits = [];
            if (/(?<![a-zà-ỹ])(?:át|xì|ace)(?![a-zà-ỹ])|(?:quân|lá(?:\s*bài)?)\s*a(?![a-zà-ỹ])/.test(cl)) rankHits.push('A');
            if (/(?:quân|lá(?:\s*bài)?)\s*j(?![a-zà-ỹ])|(?<![a-zà-ỹ])j(?![a-zà-ỹ])/.test(cl)) rankHits.push('J');
            if (/(?:quân|lá(?:\s*bài)?)\s*q(?![a-zà-ỹ])|(?<![a-zà-ỹ])q(?![a-zà-ỹ])/.test(cl)) rankHits.push('Q');
            if (/(?:quân|lá(?:\s*bài)?)\s*k(?![a-zà-ỹ])|(?<![a-zà-ỹ])k(?![a-zà-ỹ])/.test(cl)) rankHits.push('K');
            const numM = cl.match(/(?:số|quân|lá(?:\s*bài)?)\s*(10|[2-9])\b/);
            if (numM) rankHits.push(numM[1]);
            if (rankHits.length > 0) checks.push((c) => rankHits.includes(c.rank));
            else if (/số chẵn|chẵn/.test(cl)) checks.push((c) => c.num !== null && c.num % 2 === 0);
            else if (/số lẻ|lẻ/.test(cl)) checks.push((c) => c.num !== null && c.num % 2 === 1);
            else if (/(?<![a-zà-ỹ])số(?![a-zà-ỹ])/.test(cl) && !/\d/.test(cl)) checks.push((c) => c.num !== null);
          }
          if (checks.length === 0) return null;
          return (card) => checks.every((fn) => fn(card));
        };
        const abCardM = rawContent.match(/Gọi\s*\$?[A-Z]\$?\s*là biến cố\s*([\s\S]+?)\s*và\s*\$?[A-Z]\$?\s*là biến cố\s*([\s\S]+?)\./i);
        if (abCardM) {
          const pA = buildCardPred(abCardM[1]);
          const pB = buildCardPred(abCardM[2]);
          if (pA && pB) {
            const nA = deck.filter(pA).length;
            const nB = deck.filter(pB).length;
            const nAB = deck.filter((c) => pA(c) && pB(c)).length;
            const wantInter = /P\s*\([^)]*(?:\\cap|∩)/i.test(norm) && !/P\s*\([^)]*(?:\\cup|∪)/i.test(norm);
            const fav = wantInter ? nAB : (nA + nB - nAB);
            const frac = new F(fav, 52);
            return buildAnswerPlan(frac.toNumber(), {
              widgetType, choices,
              steps: [
                `Bộ bài có $52$ lá đồng khả năng: $n(A) = ${nA}$, $n(B) = ${nB}$, $n(A \\cap B) = ${nAB}$.`,
                wantInter
                  ? `$P(A \\cap B) = \\frac{${nAB}}{52} = ${frac.toPlainFraction()}$.`
                  : `$P(A \\cup B) = \\frac{${nA} + ${nB} - ${nAB}}{52} = \\frac{${fav}}{52} = ${frac.toPlainFraction()}$.`
              ]
            });
          }
        }
      }

      // Variant C: Direct formula P(A), P(B), P(A ∩ B), P(A ∪ B) (supports Vietnamese decimal commas!)
      const parseProbTok = (s) => evalExprT11(String(s || '').replace(/(\d),(\d)/g, '$1.$2'), {});
      const pAM = norm.match(/P\s*\(\s*A\s*\)\s*=\s*([0-9.,/\\frac{}]+)/);
      const pBM = norm.match(/P\s*\(\s*B\s*\)\s*=\s*([0-9.,/\\frac{}]+)/);
      const pIntM = norm.match(/P\s*\(\s*A\s*(?:\\cap|∩|và)\s*B\s*\)\s*=\s*([0-9.,/\\frac{}]+)/);
      const pUniM = norm.match(/P\s*\(\s*A\s*(?:\\cup|∪|hoặc)\s*B\s*\)\s*=\s*([0-9.,/\\frac{}]+)/);
      if (pAM && pBM && pIntM && !pUniM) {
        const pa = parseProbTok(pAM[1]), pb = parseProbTok(pBM[1]), pab = parseProbTok(pIntM[1]);
        if ([pa, pb, pab].every((p) => Number.isFinite(p) && p >= 0 && p <= 1) && pab <= Math.min(pa, pb) && pa + pb - pab <= 1 + 1e-9) {
          const ans = pa + pb - pab;
          return buildAnswerPlan(ans, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [`Áp dụng công thức cộng xác suất: $P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = ${roundHalfUpNumber(ans, 6)}$.`]
          });
        }
      } else if (pAM && pBM && pUniM && !pIntM) {
        const pa = parseProbTok(pAM[1]), pb = parseProbTok(pBM[1]), pub = parseProbTok(pUniM[1]);
        if ([pa, pb, pub].every((p) => Number.isFinite(p) && p >= 0 && p <= 1) && pub >= Math.max(pa, pb) && pub <= pa + pb + 1e-9) {
          const ans = pa + pb - pub;
          return buildAnswerPlan(ans, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [`Từ $P(A \\cup B) = P(A) + P(B) - P(A \\cap B) \\implies P(A \\cap B) = ${roundHalfUpNumber(ans, 6)}$.`]
          });
        }
      }
    }

    // 8.4 Independent Events (`independent_probability`)
    if (slug === 'independent_probability' ||
        ((/không ảnh hưởng|độc lập/i.test(lc) || (/thuyền trưởng.*cướp biển/i.test(lc) && /đồng thời|cùng\s*(?:một\s*)?lúc|cùng bắn|khai hỏa/i.test(lc) && !/sau khi|trước khi|nếu.*bị/i.test(lc))) && probabilityQuestion)) {
      // Variant 1: Two distinct probabilities p1, p2 (e.g. P(A) = 0,3, P(B) = 0,4 or %)
      const allPcts = Array.from(norm.matchAll(/\$?(\d+(?:[.,]\d+)?)\s*\\%/g)).map((m) => Number(m[1].replace(',', '.')) / 100);
      const allDecs = Array.from(norm.matchAll(/(0[.,]\d+|\\frac\{\d+\}\{\d+\})/g))
        .map((m) => evalExprT11(m[1].replace(',', '.'), {}))
        .filter((v) => v >= 0 && v <= 1);
      const probs = allPcts.length >= 2 ? allPcts : allDecs;
      const nM = norm.match(/(?:trong\s*(?:tất cả\s*)?|cả\s*|sau\s*)\$?(\d+)\$?\s*(?:lần|trận|quả|câu|lượt)/i);
      if (probs.length >= 2 && !nM && probs.every((p) => p >= 0 && p <= 1)) {
        let [p1, p2] = probs;
        const qLine = ask;
        // Isolate the actual probability target clause after "xác suất" so preamble like "nếu cả hai tàu khai hỏa..." never triggers isNeither!
        const probClause = (qLine.includes('xác suất') ? qLine.slice(qLine.lastIndexOf('xác suất') + 'xác suất'.length) : qLine).trim();
        const isFailure = (s) => /không (?:bắn |ném |ghi |đá |sút |tung )?(?:trúng|vào|thành công|thắng|đạt|bàn)|thất bại|trượt|hỏng|sai|mất/.test(s);
        const isAtLeastOne = /ít nhất\s*(?:một|1)/.test(probClause);
        const isExactlyOne = /(?:đúng|chính xác|chỉ)\s*(?:có\s*)?(?:một|1)/.test(probClause);
        const isBothSubject = /^\s*(?:để\s+)?cả\s+(?:hai\b|.+?\s+và\s+)/.test(probClause);
        const isNeither =
          /đều\s+(?:bắn\s+|ném\s+|sút\s+)?(?:không|trượt|thất bại)|không ai|không có.*nào/.test(probClause) ||
          (isBothSubject && isFailure(probClause) && !/\b(?:còn|nhưng|trong khi)\b/.test(probClause));
        const isNotBoth = /không.*cả hai/.test(probClause);
        const isUnion = /\\cup|∪|\bhoặc\b/.test(probClause);
        // Split 2-part conjunctions ("thuyền trưởng bắn trúng còn tên cướp biển bắn trượt", "A và B", "A nhưng B")
        const rawParts = isBothSubject
          ? []
          : probClause.split(/\s+(?:và|còn|nhưng|trong khi)\s+|,\s*(?:còn|nhưng|và)\s+/).map((s) => s.trim()).filter(Boolean);
        let ans;
        if (isExactlyOne) {
          ans = p1 * (1 - p2) + (1 - p1) * p2;
        } else if (isNeither) {
          ans = (1 - p1) * (1 - p2);
        } else if (isNotBoth) {
          ans = 1 - p1 * p2;
        } else if (isAtLeastOne || isUnion) {
          ans = 1 - (1 - p1) * (1 - p2);
        } else if (rawParts.length === 2) {
          // Check if pirate & captain appear in reversed order relative to the story!
          if (/cướp biển/.test(rawParts[0]) && /thuyền trưởng/.test(rawParts[1]) &&
              lc.indexOf('thuyền trưởng') < lc.indexOf('cướp biển')) {
            [p1, p2] = [p2, p1];
          }
          ans = (isFailure(rawParts[0]) ? 1 - p1 : p1) * (isFailure(rawParts[1]) ? 1 - p2 : p2);
        } else {
          ans = p1 * p2;
        }
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
          steps: [
            `Hai biến cố độc lập có $P(A) = ${p1}$, $P(B) = ${p2}$.`,
            `Dùng biến cố đối và quy tắc cộng/nhân theo yêu cầu: $P = ${roundHalfUpNumber(ans, 6)}$.`
          ]
        });
      }

      // Variant 2: Repeated identical independent trials p^n / 1 - (1-p)^n
      const pctM = norm.match(/\$?(\d+(?:[.,]\d+)?)\s*\\%/);
      const decM = norm.match(/xác suất[^.\n]*?\$(0[.,]\d+|\\frac\{\d+\}\{\d+\})\$/i);
      const p = pctM ? Number(pctM[1].replace(',', '.')) / 100 : (decM ? evalExprT11(decM[1].replace(',', '.'), {}) : NaN);
      if (Number.isFinite(p) && nM) {
        const n = parseInt(nM[1], 10);
        const qLine = ask;
        const countM = qLine.match(/(đúng|chính xác|ít nhất|không quá|nhiều nhất)\s*(\d+)\s*(?:lần|trận|quả|câu|lượt)/);
        if (countM && n <= 500 && n >= 0 && p >= 0 && p <= 1) {
          const k = Number(countM[2]);
          const trialP = /không\s+(?:ghi bàn|thành công|trúng|vào|đạt|đậu|thắng)|trượt|thất bại/.test(qLine) ? 1 - p : p;
          const pf = floatToFracT11(trialP, 100000, 1e-12) || F.fromNumberString(String(trialP));
          const qf = new F(1).sub(pf);
          const pmf = (r) => {
            if (r < 0 || r > n) return new F(0);
            let comb = 1n;
            for (let j = 1; j <= Math.min(r, n - r); j++) comb = comb * BigInt(n - j + 1) / BigInt(j);
            return new F(comb * pf.n ** BigInt(r) * qf.n ** BigInt(n - r), pf.d ** BigInt(r) * qf.d ** BigInt(n - r));
          };
          let ans = new F(0);
          if (/đúng|chính xác/.test(countM[1])) ans = pmf(k);
          else for (let r = 0; r <= n; r++) if (countM[1] === 'ít nhất' ? r >= k : r <= k) ans = ans.add(pmf(r));
          const rounding = detectRoundingDecimals(rawContent);
          const plan = buildAnswerPlan(ans.toNumber(), { widgetType, choices, roundingDecimals: rounding,
            steps: [`${n} phép thử độc lập, xác suất của biến cố được hỏi trong mỗi lần là ${trialP}.`,
              `Dùng phân phối nhị thức $P(X=r)=C_n^r p^r(1-p)^{n-r}$ và ${countM[1]} ${k} lần: $P=${ans.toLatex()}$.`] });
          if (plan?.action === 'input' && rounding === null) {
            plan.latex = ans.toLatex(); plan.plainNumeric = ans.toPlainFraction(); plan.keystrokes = buildKeystrokes(plan.latex);
          }
          return plan;
        }
        const isAtLeastOne = /ít nhất\s*(?:một|1)/.test(qLine);
        const isFailAll = /không\s+(?:ghi bàn|thành công|trúng|vào|đạt|đậu|thắng)|trượt|thất bại|sai cả/.test(qLine);
        let ans;
        let desc;
        if (isAtLeastOne && isFailAll) {
          ans = 1 - Math.pow(p, n);
          desc = `1 - ${p}^{${n}}`;
        } else if (isAtLeastOne) {
          ans = 1 - Math.pow(1 - p, n);
          desc = `1 - (1 - ${p})^{${n}}`;
        } else if (isFailAll) {
          ans = Math.pow(1 - p, n);
          desc = `(1 - ${p})^{${n}}`;
        } else {
          ans = Math.pow(p, n);
          desc = `${p}^{${n}}`;
        }
        return buildAnswerPlan(ans, {
          widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
          steps: [
            `Các lần thử độc lập nhau, xác suất thành công mỗi lần là $p = ${p}$, xác suất không thành công là $1 - p = ${roundHalfUpNumber(1 - p, 4)}$.`,
            `Áp dụng công thức nhân xác suất cho $n = ${n}$ lần: $P = ${desc} \\approx ${roundHalfUpNumber(ans, 6)}$.`
          ]
        });
      }
    }

    // 8.5 Sample-space match-table subset predicate classification (e.g. Manchester United 8 matches)
    if (/tập(?:\s+hợp)?\s+con/i.test(lc) && /không gian mẫu/i.test(lc) && choices.length >= 2) {
      const subM = norm.replace(/\$/g, '').match(/bao gồm kết quả của\s+(?:các\s+)?(?:trận(?:\s+đấu)?|lượt|vòng|trò chơi)\s*([0-9,\s]+(?:và\s*\d+)?)/i);
      const tblLines = norm.split(/\r?\n/).filter((l) => l.includes('|') && !/^[\s|:-]+$/.test(l));
      if (subM && tblLines.length >= 3) {
        const targetNums = new Set(Array.from(subM[1].matchAll(/\d+/g)).map((m) => Number(m[0])));
        const rows = [];
        for (let r = 1; r < tblLines.length; r++) {
          const cells = tblLines[r].split('|').map((c) =>
            c.replace(/\\(?:red|blue|green|purple|text|qquad|quad|,)\b/g, ' ').replace(/[{}$\\]/g, '').trim()
          );
          if (cells.length < 3) continue;
          const idxM = cells[0].match(/(\d+)/);
          const s1M = cells[1].match(/(-?\d+)/);
          const s2M = cells[2].match(/(-?\d+)/);
          if (idxM && s1M && s2M) {
            const a = Number(s1M[1]), b = Number(s2M[1]);
            rows.push({ num: Number(idxM[1]), win: a > b, loss: a < b, draw: a === b });
          }
        }
        if (rows.length >= 3 && targetNums.size >= 1) {
          const sameSet = (setA, setB) => setA.size === setB.size && Array.from(setA).every((x) => setB.has(x));
          const hits = [];
          choices.forEach((ch, idx) => {
            const t = plainProse(ch.content || ch.text || '');
            const isOpp = /đối thủ|đối phương/.test(t);
            let pred = null;
            if (/không hòa/.test(t) || /thắng hoặc thua|thua hoặc thắng/.test(t)) pred = (m) => !m.draw;
            else if (/không thắng/.test(t)) pred = (m) => (isOpp ? !m.loss : !m.win);
            else if (/không thua/.test(t)) pred = (m) => (isOpp ? !m.win : !m.loss);
            else if (/thắng hoặc hòa|hòa hoặc thắng/.test(t)) pred = (m) => (isOpp ? (m.loss || m.draw) : (m.win || m.draw));
            else if (/thua hoặc hòa|hòa hoặc thua/.test(t)) pred = (m) => (isOpp ? (m.win || m.draw) : (m.loss || m.draw));
            else if (/\bthắng\b/.test(t)) pred = (m) => (isOpp ? m.loss : m.win);
            else if (/\bthua\b/.test(t)) pred = (m) => (isOpp ? m.win : m.loss);
            else if (/\bhòa\b/.test(t)) pred = (m) => m.draw;
            if (pred) {
              const matched = new Set(rows.filter(pred).map((m) => m.num));
              if (sameSet(matched, targetNums)) hits.push(idx);
            }
          });
          if (hits.length > 0) {
            const steps = [
              `Xét kết quả từng trận trong bảng: tập hợp con {${Array.from(targetNums).join(', ')}} khớp đúng mô tả ở ${hits.map((i) => String.fromCharCode(65 + i)).join(', ')}.`
            ];
            return (info.multipleSelect || hits.length > 1)
              ? { ok: true, action: 'multi_radio', choiceIndices: hits, choiceIndex: hits[0], steps }
              : { ok: true, action: 'radio', choiceIndex: hits[0], steps };
          }
        }
      }
    }

    return null;
  }

  // =========================================================================
  // 11. CHAPTER 9 SOLVER — Đạo hàm (ALL 22 exercises!)
  // =========================================================================
  function parseTableAndValueDefs(norm) {
    const fnData = {}; // name -> { vals: Map(x->y), ders: Map(x->y'), ast?, varName? }
    const ensure = (nm) => { if (!fnData[nm]) fnData[nm] = { vals: new Map(), ders: new Map() }; return fnData[nm]; };

    // 1. Parse Markdown table: x | f(x) | h(x) | f'(x) | h'(x)
    const tblLines = norm.split(/\r?\n/).filter((l) => l.includes('|') && !/^[\s|:-]+$/.test(l));
    if (tblLines.length >= 2) {
      const headers = tblLines[0].split('|').map((c) => c.replace(/\$/g, '').trim()).filter(Boolean);
      const xCol = headers.findIndex((h) => /^x$/i.test(h));
      if (xCol !== -1) {
        for (let r = 1; r < tblLines.length; r++) {
          const cells = tblLines[r].split('|').map((c) => c.replace(/\$/g, '').trim()).filter(Boolean);
          if (cells.length < headers.length) continue;
          const xVal = evalExprT11(cells[xCol], {});
          if (!Number.isFinite(xVal)) continue;
          for (let c = 0; c < headers.length; c++) {
            if (c === xCol) continue;
            const hm = headers[c].match(/^([a-zA-Z])\s*('?)\s*\(\s*x\s*\)$/);
            if (!hm) continue;
            const yVal = evalExprT11(cells[c], {});
            if (!Number.isFinite(yVal)) continue;
            const rec = ensure(hm[1]);
            if (hm[2] === "'") rec.ders.set(xVal, yVal);
            else rec.vals.set(xVal, yVal);
          }
        }
      }
    }

    // 2. Parse inline point values: f(-2) = 8, f'(-2) = 4
    for (const m of norm.matchAll(/\b([a-zA-Z])\s*('?)\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/g)) {
      const nm = m[1], isDer = m[2] === "'", xv = Number(m[3]), yv = evalExprT11(m[4], {});
      if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
      const rec = ensure(nm);
      if (isDer) rec.ders.set(xv, yv);
      else rec.vals.set(xv, yv);
    }

    // 3. Parse explicit function definitions: h(x) = x^3, G(x) = f(x) * g(x)
    for (const m of norm.matchAll(/\b([a-zA-Z])\s*\(\s*([a-z])\s*\)\s*=\s*([^\n$,;?]+?)(?=\$|\\\\|\n|,|\.|;|\?|$)/g)) {
      const nm = m[1], v = m[2], ex = m[3].trim();
      if (!ex || ex.includes('[[☃')) continue;
      const rec = ensure(nm);
      rec.expr = ex;
      rec.varName = v;
    }

    // Build ASTs with abstract function names known
    const abstractSet = new Set(Object.keys(fnData));
    for (const [nm, rec] of Object.entries(fnData)) {
      if (rec.expr) {
        rec.ast = parseLatexToAST(rec.expr, { abstractFns: abstractSet });
      }
      rec.val = (x) => {
        for (const [k, v] of rec.vals.entries()) if (Math.abs(k - x) < 1e-6) return v;
        return NaN;
      };
      rec.der = (x) => {
        for (const [k, v] of rec.ders.entries()) if (Math.abs(k - x) < 1e-6) return v;
        return NaN;
      };
    }
    return fnData;
  }

  function solveCh9Derivatives(rawContent, choices, slug, widgetType, info) {
    const norm = normT11Latex(rawContent);
    const lc = norm.toLowerCase();
    // Guard: never run Ch9 derivative solver on non-derivative questions (unless explicit Ch9 slug)
    const isCh9Signal = /'|đạo hàm|tiếp tuyến|hàm hợp|derivative|tangent|composite/i.test(norm);
    if (!isCh9Signal) return null;

    // 9.1 Graphical derivative comparison & estimation (`graphs-of-functions-and-their-derivatives`)
    if (slug === 'graphs-of-functions-and-their-derivatives' ||
        (/so sánh/i.test(lc) && (norm.match(/[a-zA-Z]'\s*\([^)]+\)/g) || []).length >= 2) ||
        (/ước tính/i.test(lc) && /[a-zA-Z]'\s*\([^)]+\)/.test(norm))) {
      const gd =
        (info.graphieData?.isVectorGraph ? info.graphieData : null) ||
        info.vectorGraph ||
        (Array.isArray(info.vectorGraphs) && info.vectorGraphs[0]) ||
        info.graphieData ||
        null;
      const readSlope = (x) => {
        if (!gd) return NaN;
        if (typeof gd.slopeAt === 'function') return gd.slopeAt(x);
        if (gd.isVectorGraph) return queryAnyGraphAtX(gd, x).slope;
        if (gd.sampleSlopes && Number.isFinite(Number(gd.sampleSlopes[String(x)]))) return Number(gd.sampleSlopes[String(x)]);
        return NaN;
      };

      const cmpM = norm.match(/[a-zA-Z]'\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)[\s\\_$]+([a-zA-Z])'\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)/);
      if (cmpM && gd) {
        const x1 = Number(cmpM[1]), x2 = Number(cmpM[3]);
        const s1 = readSlope(x1);
        const s2 = readSlope(x2);
        if (Number.isFinite(s1) && Number.isFinite(s2)) {
          const wantOp = s1 < s2 ? '<' : '>';
          const idx = choices.findIndex((c) => String(c.content || '').includes(wantOp));
          if (idx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: idx,
              steps: [`Độ dốc tiếp tuyến tại $x=${x1}$ là ${roundHalfUpNumber(s1, 2)}, tại $x=${x2}$ là ${roundHalfUpNumber(s2, 2)} → chọn \`${wantOp}\`.`]
            };
          }
        }
      }

      // 9.1b Estimate f'(a) from graph (`Ước tính h'(10).`)
      const estM = norm.match(/[a-zA-Z]'\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*\)/);
      if (estM && gd && choices.length >= 2) {
        const x0 = Number(estM[1]);
        const sl = readSlope(x0);
        if (Number.isFinite(sl)) {
          let bestIdx = -1, bestDiff = Infinity;
          for (let i = 0; i < choices.length; i++) {
            const val = evalExprT11(normT11Latex(choices[i].content || choices[i].text || '').replace(/\$/g, ''), {});
            if (Number.isFinite(val)) {
              const d = Math.abs(val - sl);
              if (d < bestDiff) { bestDiff = d; bestIdx = i; }
            }
          }
          if (bestIdx !== -1 && bestDiff < Math.max(0.35, Math.abs(sl) * 0.25)) {
            return {
              ok: true, action: 'radio', choiceIndex: bestIdx,
              steps: [
                `Tính hệ số góc tiếp tuyến của đồ thị tại $x = ${x0}$ từ đường cong vector: $f'(${x0}) \\approx ${roundHalfUpNumber(sl, 3)}$.`,
                `Đối chiếu các phương án → chọn ${choices[bestIdx].content}.`
              ]
            };
          }
        }
      }
    }

    // 9.2 Formal & Alternate Limit Definition of Derivative (`the-formal-and-alternate-form-of-the-derivative`)
    if (slug === 'the-formal-and-alternate-form-of-the-derivative' ||
        (/mô tả phép đạo hàm nào|định nghĩa đạo hàm|biểu thức nào bằng với\s*\$?[a-zA-Z]'/i.test(lc) && (/\\lim/.test(norm) || choices.some((c) => /\\lim/.test(c.content || ''))))) {
      // 9.2b Reverse form: "Biểu thức nào bằng với f'(a) của hàm số f(x) = ...?" -> choices are limits!
      const revM = norm.match(/[a-zA-Z]'\s*\(\s*([^)]+)\s*\).*?[a-zA-Z]\s*\(\s*([a-z])\s*\)\s*=\s*([^$?\n]+)/i);
      if (revM && !/\\lim/.test(norm) && choices.length >= 2 && choices.some((c) => /\\lim/.test(c.content || ''))) {
        const pt = evalExprT11(revM[1], {});
        const cv = revM[2];
        const fAst = parseLatexToAST(revM[3].trim());
        const dAst = diffAST(fAst, cv);
        const trueDer = Number.isFinite(pt) ? evalAST(dAst, { [cv]: pt }) : NaN;
        const collectVars = (node, out = new Set()) => {
          if (!node || typeof node !== 'object') return out;
          if (node.type === 'var' && node.name !== 'e' && node.name !== 'pi') out.add(node.name);
          if (node.left) collectVars(node.left, out);
          if (node.right) collectVars(node.right, out);
          if (node.arg) collectVars(node.arg, out);
          if (node.base) collectVars(node.base, out);
          if (node.exp) collectVars(node.exp, out);
          if (Array.isArray(node.args)) node.args.forEach((a) => collectVars(a, out));
          return out;
        };
        if (Number.isFinite(trueDer)) {
          let bestIdx = -1;
          for (let i = 0; i < choices.length; i++) {
            const cn = normT11Latex(choices[i].content || '');
            const ls = parseLimitTarget(cn);
            if (!ls) continue;
            const lv = ls.variable || 'h';
            // For alternate form \lim_{x->a}, verify a == pt; for formal form \lim_{h->0}, verify a == 0!
            if (lv === 'h' && Math.abs(ls.a) > 1e-4) continue;
            if (lv !== 'h' && Math.abs(ls.a - pt) > 1e-4) continue;
            const cAst = parseLatexToAST(ls.expr);
            const vars = collectVars(cAst);
            // Reject fake limits containing an extra unbound variable (e.g. `x` inside `\lim_{h->0}`!)
            if (Array.from(vars).some((vn) => vn !== lv)) continue;
            const limVal = computeLimitNumeric((t) => evalAST(cAst, { [lv]: t }), ls.dir, ls.a);
            if (limVal.kind === 'finite' && Math.abs(limVal.value - trueDer) < 1e-4 * Math.max(1, Math.abs(trueDer))) {
              bestIdx = i;
              break;
            }
          }
          if (bestIdx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: bestIdx,
              steps: [
                `Tính giá trị đạo hàm chính xác tại $x = ${revM[1]}$: $f'(${revM[1]}) = ${roundHalfUpNumber(trueDer, 5)}$.`,
                `Kiểm tra định nghĩa giới hạn $f'(a) = \\lim_{h\\to 0}\\frac{f(a+h)-f(a)}{h} = \\lim_{x\\to a}\\frac{f(x)-f(a)}{x-a}$ → chọn ${choices[bestIdx].content}.`
              ]
            };
          }
        }
      }
      const limSpec = parseLimitTarget(norm);
      if (limSpec && choices.length >= 2) {
        const limAst = parseLatexToAST(limSpec.expr);
        const v = limSpec.variable || 'x';
        const trueLim = computeLimitNumeric((t) => evalAST(limAst, { [v]: t }), limSpec.dir, limSpec.a);
        if (trueLim.kind === 'finite') {
          let bestIdx = -1;
          for (let i = 0; i < choices.length; i++) {
            const cn = normT11Latex(choices[i].content || '');
            // Format: "$f'(e)$ của hàm số $f(x)=\ln x$"
            const cm = cn.match(/[a-zA-Z]'\s*\(([^)]+)\).*?[a-zA-Z]\s*\(\s*([a-z])\s*\)\s*=\s*([^$\n]+)/i);
            if (!cm) continue;
            const pt = evalExprT11(cm[1], {});
            const cv = cm[2];
            const fAst = parseLatexToAST(cm[3].trim());
            if (!Number.isFinite(pt)) continue;
            const dAst = diffAST(fAst, cv);
            const derAtPt = evalAST(dAst, { [cv]: pt });
            if (!Number.isFinite(derAtPt)) continue;
            if (Math.abs(derAtPt - trueLim.value) > 1e-4 * Math.max(1, Math.abs(trueLim.value))) continue;
            // Extra check: for alternate form \lim_{x->a} (f(x)-f(a))/(x-a), verify a == pt!
            if (v !== 'h' && Number.isFinite(limSpec.a) && Math.abs(limSpec.a - pt) > 1e-4) continue;
            bestIdx = i;
            break;
          }
          if (bestIdx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: bestIdx,
              steps: [
                `So khớp với định nghĩa đạo hàm $f'(a) = \\lim_{x\\to a}\\frac{f(x)-f(a)}{x-a}$ (hoặc $\\lim_{h\\to 0}\\frac{f(a+h)-f(a)}{h}$):`,
                `Giá trị giới hạn bằng $${roundHalfUpNumber(trueLim.value, 5)}$, trùng khớp chính xác với ${choices[bestIdx].content}.`
              ]
            };
          }
        }
      }
    }

    // 9.3 Tangent Line Equation & Slope From 2 Points (`derivative-at-a-point-as-slope-of-tangent-line`)
    if (slug === 'derivative-at-a-point-as-slope-of-tangent-line' ||
        /phương trình tiếp tuyến|hệ số góc.*tiếp tuyến|đường tiếp tuyến.*tại điểm.*đi qua điểm/i.test(lc)) {
      // 9.3b Slope from 2 explicit points on tangent line: "tại điểm (-1; 5) và đi qua điểm (-7; 7). Tìm f'(-1)"
      const twoPts = Array.from(norm.replace(/~/g, '').matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g))
        .map((m) => [Number(m[1]), Number(m[2])]);
      if (twoPts.length >= 2 && /đi qua điểm/i.test(lc) && !/phương trình/i.test(lc)) {
        const [x1, y1] = twoPts[0];
        const [x2, y2] = twoPts[1];
        if (Math.abs(x2 - x1) > 1e-9) {
          const slope = (y2 - y1) / (x2 - x1);
          const F = getFracClass();
          const fracStr = (Number.isInteger(y2 - y1) && Number.isInteger(x2 - x1))
            ? new F(y2 - y1, x2 - x1).toLatex()
            : roundHalfUpNumber(slope, 4);
          return buildAnswerPlan(slope, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [
              `Tiếp tuyến đi qua hai điểm $(${x1}; ${y1})$ và $(${x2}; ${y2})$.`,
              `Đạo hàm tại tiếp điểm chính bằng hệ số góc tiếp tuyến: $f'(${x1}) = \\frac{${y2} - (${y1})}{${x2} - (${x1})} = ${fracStr}$.`
            ]
          });
        }
      }
      const fnData = parseTableAndValueDefs(norm);
      const ptM = norm.match(/tại\s*(?:điểm\s*)?\$?[a-z]\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/i);
      const firstRec = Object.values(fnData)[0];
      let a = ptM ? evalExprT11(ptM[1], {}) : NaN;
      if (!Number.isFinite(a) && firstRec && firstRec.vals.size > 0) a = Array.from(firstRec.vals.keys())[0];
      if (firstRec && Number.isFinite(a)) {
        let y0 = firstRec.val(a);
        let slope = firstRec.der(a);
        if (!Number.isFinite(y0) && firstRec.ast) y0 = evalAST(firstRec.ast, { [firstRec.varName || 'x']: a });
        if (!Number.isFinite(slope) && firstRec.ast) slope = evalAST(diffAST(firstRec.ast, firstRec.varName || 'x'), { [firstRec.varName || 'x']: a });

        if (Number.isFinite(slope) && /hệ số góc/i.test(lc) && !/phương trình/i.test(lc)) {
          return buildAnswerPlan(slope, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [`Hệ số góc tiếp tuyến tại $x_0 = ${a}$ là $k = f'(${a}) = ${formatExactNumberT11(slope)?.plainNumeric || roundHalfUpNumber(slope, 4)}$.`]
          });
        }
        if (Number.isFinite(y0) && Number.isFinite(slope)) {
          if (widgetType === 'radio' && choices.length >= 2) {
            // Verify each choice line equation LHS(x, y) = RHS(x, y) passes through (a, y0) AND (a + 1, y0 + slope)!
            for (let i = 0; i < choices.length; i++) {
              const cn = normT11Latex(choices[i].content || '').replace(/\$/g, '').trim();
              if (!cn.includes('=')) continue;
              const [L, R] = cn.split('=');
              const e1 = evalExprT11(`(${L}) - (${R})`, { x: a, y: y0 });
              const e2 = evalExprT11(`(${L}) - (${R})`, { x: a + 1, y: y0 + slope });
              if (Number.isFinite(e1) && Number.isFinite(e2) && Math.abs(e1) < 1e-5 && Math.abs(e2) < 1e-5) {
                return {
                  ok: true, action: 'radio', choiceIndex: i,
                  steps: [
                    `Tiếp tuyến tại $x_0 = ${a}$ đi qua $(${a}; ${y0})$ và có hệ số góc $k = f'(${a}) = ${slope}$.`,
                    `Phương trình tiếp tuyến: $y - (${y0}) = ${slope}(x - (${a})) \\iff$ ${choices[i].content}.`
                  ]
                };
              }
            }
          } else if (widgetType === 'expression') {
            const b = y0 - slope * a;
            const mF = formatExactNumberT11(slope);
            const bF = formatExactNumberT11(Math.abs(b));
            const mPart = Math.abs(slope) < 1e-9 ? '' : (Math.abs(slope - 1) < 1e-9 ? 'x' : (Math.abs(slope + 1) < 1e-9 ? '-x' : `${mF.latex}x`));
            const bPart = Math.abs(b) < 1e-9 ? (mPart ? '' : '0') : (b > 0 ? (mPart ? `+${bF.latex}` : bF.latex) : `-${bF.latex}`);
            const rhsLatex = `${mPart}${bPart}`;
            const hasYOutside = /y\s*=\s*\$?\s*\[\[☃/.test(norm);
            const finalLatex = hasYOutside ? rhsLatex : `y=${rhsLatex}`;
            return {
              ok: true, action: 'input', latex: finalLatex, plainNumeric: '', keystrokes: buildKeystrokes(finalLatex),
              steps: [
                `Tiếp điểm $(${a}; ${y0})$, hệ số góc $k = f'(${a}) = ${mF.latex}$.`,
                `Phương trình tiếp tuyến: $y = ${rhsLatex}$.`
              ]
            };
          }
        }
      }
    }

    // 9.4 Identify Mistake Step (`differentiating-linear-functions`)
    if (slug === 'differentiating-linear-functions' ||
        /có làm sai bước nào không|sai ở bước nào/i.test(lc)) {
      const fnM = norm.match(/(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*([^\n$?]+)/);
      if (fnM && choices.length >= 2) {
        const fnExpr = fnM[1].replace(/[.,;]+$/, '').trim();
        const trueDerivAst = diffAST(parseLatexToAST(fnExpr), 'x');
        const testXs = [1.3, 2.7, 4.1];
        const trueVals = testXs.map((x) => evalAST(trueDerivAst, { x }));

        // Extract every `\text{Bước k} [\n&&&]= expr` across line breaks (`\dfrac{}{}` already stripped by norm)
        const stepMatches = Array.from(norm.matchAll(/\\text\s*\{\s*Bước\s*(\d+)\s*\}[\s&]*=\s*([\s\S]*?)(?=\\\\\\\\|\\\\|\\text\s*\{\s*Bước|\\end\{align|$)/gi));
        let firstBadStep = -1;
        for (const sm of stepMatches) {
          const stepNum = parseInt(sm[1], 10);
          const stepExpr = sm[2].replace(/\\end\{align\*?\}/g, '').replace(/\s+/g, ' ').trim();
          const stepAst = parseLatexToAST(stepExpr);
          let stepOk = true;
          for (let k = 0; k < testXs.length; k++) {
            const sv = evalAST(stepAst, { x: testXs[k] });
            if (!Number.isFinite(sv) || Math.abs(sv - trueVals[k]) > 1e-5 * Math.max(1, Math.abs(trueVals[k]))) {
              stepOk = false; break;
            }
          }
          if (!stepOk) { firstBadStep = stepNum; break; }
        }
        const idx = firstBadStep !== -1
          ? choices.findIndex((c) => new RegExp(`Bước\\s*${firstBadStep}\\b`, 'i').test(c.content || ''))
          : choices.findIndex((c) => /không mắc lỗi|không sai|đúng/i.test(c.content || ''));
        if (idx !== -1) {
          return {
            ok: true, action: 'radio', choiceIndex: idx,
            steps: [
              `Kiểm tra giá trị đạo hàm của từng bước biến đổi đối chiếu với đạo hàm đúng của $y = ${fnExpr}$.`,
              firstBadStep !== -1 ? `Bước đầu tiên sai là **Bước ${firstBadStep}**.` : `Mọi bước biến đổi đều đúng → chọn "${choices[idx].content}".`
            ]
          };
        }
      }
    }

    // 9.5 Identify Composite Functions (`identify-composite-functions`)
    if (slug === 'identify-composite-functions' ||
        (/có phải là hàm hợp không/i.test(lc) && (/hàm trong.*hàm ngoài/i.test(lc) || /\bw\b.*\bu\b|\bu\b.*\bw\b/i.test(lc) || choices.some((c) => /không phải là hàm hợp/i.test(c.content || ''))))) {
      const fnM = norm.match(/\b([a-zA-Z])\s*\(\s*([a-z])\s*\)\s*=\s*([^\n$?]+)/);
      if (fnM && choices.length >= 2) {
        const v = fnM[2];
        const hAst = parseLatexToAST(fnM[3].trim());
        // Detect outer/inner function symbols from "viết hàm hợp dưới dạng $w(u(x))$" (default w = outer, u = inner)
        const formSymM = norm.match(/dưới dạng\s*\$?\s*([a-zA-Z])\s*\(\s*([a-zA-Z])\s*\(\s*[a-z]\s*\)\s*\)/i);
        const outerSym = formSymM ? formSymM[1] : 'w';
        const innerSym = formSymM ? formSymM[2] : 'u';
        // Sample broadly across positive & negative domains so functions like log(6x^2 - 11) or sqrt(x - 5) always have valid finite points!
        const candXs = [0.37, 0.73, 1.41, 2.31, 3.17, 4.73, 7.19, 11.3, 17.7, -0.63, -1.73, -3.11, -6.27];
        const validPts = [];
        for (const x of candXs) {
          const hv = evalAST(hAst, { [v]: x });
          if (Number.isFinite(hv)) validPts.push({ x, hVal: hv });
        }
        let matchedIdx = -1;
        if (validPts.length >= 3) {
          const inRe = new RegExp(`\\b${innerSym}\\s*\\(\\s*[a-z]\\s*\\)\\s*=\\s*([^$,;\\n]+?)(?=\\$|\\s+và(?![a-zà-ỹ])|[.,;]\\s|$)`, 'i');
          const outRe = new RegExp(`\\b${outerSym}\\s*\\(\\s*[a-z]\\s*\\)\\s*=\\s*([^$,;\\n]+?)(?=\\$|\\s+và(?![a-zà-ỹ])|[.,;]?\\s*$)`, 'i');
          for (let i = 0; i < choices.length; i++) {
            const cn = normT11Latex(choices[i].content || '');
            if (/không phải là hàm hợp/i.test(cn)) continue;
            const inM = cn.match(/hàm trong"?\s*là\s*\$([^$]+)\$/i) || cn.match(inRe);
            const outM = cn.match(/hàm ngoài"?\s*là\s*\$([^$]+)\$/i) || cn.match(outRe);
            if (!inM || !outM) continue;
            const uAst = parseLatexToAST(inM[1].replace(/\$/g, '').replace(/[.,;]+$/, '').trim());
            const wAst = parseLatexToAST(outM[1].replace(/\$/g, '').replace(/[.,;]+$/, '').trim());
            let okAll = true;
            for (let k = 0; k < validPts.length; k++) {
              const { x, hVal } = validPts[k];
              const uVal = evalAST(uAst, { [v]: x, x });
              const compVal = evalAST(wAst, { [v]: uVal, x: uVal, [innerSym]: uVal, u: uVal });
              if (!Number.isFinite(compVal) || Math.abs(compVal - hVal) > 1e-4 * Math.max(1, Math.abs(hVal))) {
                okAll = false; break;
              }
            }
            if (okAll) { matchedIdx = i; break; }
          }
        }
        if (matchedIdx === -1) {
          matchedIdx = choices.findIndex((c) => /không phải là hàm hợp/i.test(c.content || ''));
        }
        if (matchedIdx !== -1) {
          return {
            ok: true, action: 'radio', choiceIndex: matchedIdx,
            steps: [
              `Kiểm tra phép hợp $${outerSym}(${innerSym}(x))$ cho từng phương án đối chiếu với $${fnM[1]}(${v}) = ${fnM[3].trim()}$.`,
              `Kết luận: ${choices[matchedIdx].content}.`
            ]
          };
        }
      }
    }

    // 9.6 Table & Abstract Function Rules via Dual-Number Automatic Differentiation (`basic-differentiation-rules`, `product_rule`, `quotient_rule`, `chain_rule_1`)
    const fnData = parseTableAndValueDefs(norm);
    const hasTableOrAbstract = Object.values(fnData).some((r) => r.vals.size > 0 || r.ders.size > 0);
    if (hasTableOrAbstract) {
      const abstractSet = new Set(Object.keys(fnData));
      // Pattern A: `[expr]' tại điểm x = a` OR `\frac{d}{dx}[expr]` tại x = a
      const targetBracketM =
        norm.match(/\[([^\]]+)\]\s*'\s*\$?\s*tại(?:\s*điểm)?\s*\$?([a-z])\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/i) ||
        norm.match(/\\frac\s*\{\s*d\s*\}\s*\{\s*d([a-z])\s*\}\s*[\[\(]([^\]\)]+)[\]\)]\s*\$?\s*tại(?:\s*điểm)?\s*\$?[a-z]\s*=\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})/i);
      // Pattern B: `G'(2) = [[☃`, `h'(3) = ?`, or `Tính h'(3)` (never match given inline values like `f'(-2) = 4`!)
      const targetCallM =
        norm.match(/\b([a-zA-Z])\s*'\s*\(\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*\)\s*=\s*(?:\$|\[\[☃|\?|$)/) ||
        norm.match(/(?:tính|tìm|giá trị(?:\s+của)?|find|evaluate)\s+\$?([a-zA-Z])\s*'\s*\(\s*([+-]?\d+(?:\.\d+)?|\\frac\{[^}]+\}\{[^}]+\})\s*\)/i);

      let targetAst = null, evalAtX = NaN, targetDesc = '';
      if (targetBracketM) {
        const isLeibniz = targetBracketM[0].startsWith('\\frac');
        targetDesc = (isLeibniz ? targetBracketM[2] : targetBracketM[1]).trim();
        targetAst = parseLatexToAST(targetDesc, { abstractFns: abstractSet });
        evalAtX = evalExprT11(targetBracketM[3], {});
      } else if (targetCallM && fnData[targetCallM[1]] && fnData[targetCallM[1]].ast) {
        const fnNm = targetCallM[1];
        targetDesc = fnData[fnNm].expr;
        targetAst = fnData[fnNm].ast;
        evalAtX = evalExprT11(targetCallM[2], {});
      }

      if (targetAst && Number.isFinite(evalAtX)) {
        const dual = evalDualAST(targetAst, { x: evalAtX }, fnData, 'x');
        if (Number.isFinite(dual.d)) {
          return buildAnswerPlan(dual.d, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent),
            steps: [
              `Áp dụng quy tắc tính đạo hàm (tổng, tích, thương, hàm hợp) cho biểu thức $${targetDesc}$ tại $x = ${evalAtX}$.`,
              `Thay các giá trị từ đề bài/bảng giá trị thu được đạo hàm bằng $${formatExactNumberT11(dual.d)?.plainNumeric || roundHalfUpNumber(dual.d, 4)}$.`
            ]
          });
        }
      }
    }

    // 9.7 Universal 1st & 2nd Symbolic / Numeric Derivative Engine (13 exercises!)
    // Covers: power-rule-intro, differentiate-negative-powers, differentiate-fractional-powers,
    // power-rule-basic, differentiate-radical-functions-intro, differentiate-rational-functions,
    // exp-log-trig-radical-composite-diff, differentiate-sine-and-cosine, derivatives-of-ex-and-lnx,
    // differentiate-exponential-functions-intro, differentiate-products, differentiate-quotients, second-derivatives
    const isSecondDeriv = slug === 'second-derivatives' || /''|đạo hàm cấp hai|second derivative/i.test(norm);
    const derivOrder = isSecondDeriv ? 2 : 1;

    // Extract target function expression and optional evaluation point x = a
    let exprStr = '', varName = 'x', evalPt = NaN;

    // Pattern 0: Leibniz notation `\frac{d}{dx}[...]` or `\frac{d^2}{dx^2}[...]`
    const leibM = norm.match(/\\frac\s*\{\s*d(?:\^\{?2\}?)?\s*\}\s*\{\s*d([a-z])(?:\^\{?2\}?)?\s*\}\s*[\[\(\{]([^\]\)$]+)[\]\)\}]/);
    if (leibM) {
      varName = leibM[1];
      exprStr = leibM[2].trim();
    }

    // Pattern 1: inline `(expr)'` or `[expr]'` (never match bare symbol like `y'`, `y''`, `h'(x)`, `h''(x)`!)
    if (!exprStr) {
      const inlineDerivM = norm.match(/\$([^$]*?)\s*'{1,2}\s*(?:=|\$)/);
      if (inlineDerivM && !/^[a-zA-Z]\s*'{0,2}\s*(?:\([^)]*\))?$/.test(inlineDerivM[1].trim())) {
        let inner = inlineDerivM[1].trim();
        if ((inner.startsWith('(') && inner.endsWith(')')) || (inner.startsWith('[') && inner.endsWith(']'))) {
          inner = inner.slice(1, -1).trim();
        }
        exprStr = inner;
      }
    }

    // Pattern 2: explicit function definition `f(x) = ...`, `g(t) = ...`, `p(x) = ...`, `y = ...`
    if (!exprStr) {
      const defM = norm.match(/(?:([a-ce-zA-Z])\s*\(\s*([a-z])\s*\)|(y))\s*=\s*([^$\n]+)/);
      if (defM && !defM[4].includes('[[☃')) {
        varName = defM[2] || 'x';
        exprStr = defM[4].replace(/[.,;!?]\s*$/, '').trim();
      }
    }

    // Auto-detect non-x variable (e.g. t, u, s, w, r) if `x` isn't in exprStr
    if (exprStr && varName === 'x' && !/(?<![a-zA-Z\\])x(?![a-zA-Z])/.test(exprStr)) {
      const stripped = exprStr.replace(/\\[a-zA-Z]+/g, ' ');
      const otherVars = Array.from(new Set(Array.from(stripped.matchAll(/(?<![a-zA-Z])([tsuwzrnv])(?![a-zA-Z])/g)).map((m) => m[1])));
      if (otherVars.length === 1) varName = otherVars[0];
    }

    // Detect evaluation point: `g'(27) =`, `F'(3) =`, `p'(-2) =`, `tại điểm x = -1`, `tại x = \pi`
    const ptCallM = norm.match(/\b[a-ce-zA-Z]\s*'{1,2}\s*\(\s*([+-]?[0-9./\\frac{}\pi-]+)\s*\)/);
    const ptWordM = norm.match(/tại(?:\s*điểm)?\s*\$?([a-z])\s*=\s*([^$?.,\s]+)/i);
    if (ptCallM && !/^[a-z]$/.test(ptCallM[1].trim())) {
      evalPt = evalExprT11(ptCallM[1], {});
    } else if (ptWordM) {
      varName = ptWordM[1];
      evalPt = evalExprT11(ptWordM[2], {});
    }

    if (exprStr) {
      const baseAst = parseLatexToAST(exprStr);
      let dAst = simplifyAST(diffAST(baseAst, varName));
      if (derivOrder === 2) dAst = simplifyAST(diffAST(dAst, varName));
      const dLatex = astToLatex(dAst);

      // Case A: Evaluate derivative at a specific point x = evalPt
      if (Number.isFinite(evalPt)) {
        const val = evalAST(dAst, { [varName]: evalPt });
        if (Number.isFinite(val)) {
          return buildAnswerPlan(val, {
            widgetType, choices, roundingDecimals: detectRoundingDecimals(rawContent), allowRadical: true, allowPi: true,
            steps: [
              `Tính đạo hàm${derivOrder === 2 ? ' cấp hai' : ''} của $${exprStr}$: $${dLatex}$.`,
              `Thay $${varName} = ${roundHalfUpNumber(evalPt, 4)}$ vào đạo hàm thu được $${formatExactNumberT11(val, { allowRadical: true })?.latex || roundHalfUpNumber(val, 4)}$.`
            ]
          });
        }
      }

      // Case B: Radio with symbolic derivative expressions (verify at 4 distinct safe test points!)
      if (widgetType === 'radio' && choices.length >= 2) {
        const testPts = [0.73, 1.41, 2.27, 3.19];
        const trueVals = testPts.map((x) => evalAST(dAst, { [varName]: x }));
        if (trueVals.every(Number.isFinite)) {
          let bestIdx = -1;
          for (let i = 0; i < choices.length; i++) {
            const cn = normT11Latex(choices[i].content || choices[i].latex || '')
              .replace(/\$/g, '')
              .replace(/^[a-zA-Z]'{1,2}(?:\([^)]+\))?\s*=\s*/, '')
              .trim();
            if (!cn) continue;
            const cAst = parseLatexToAST(cn);
            let okAll = true;
            for (let k = 0; k < testPts.length; k++) {
              const cv = evalAST(cAst, { [varName]: testPts[k], x: testPts[k] });
              const tv = trueVals[k];
              if (!Number.isFinite(cv) || Math.abs(cv - tv) > 1e-4 * Math.max(1, Math.abs(tv))) {
                okAll = false; break;
              }
            }
            if (okAll) { bestIdx = i; break; }
          }
          if (bestIdx !== -1) {
            return {
              ok: true, action: 'radio', choiceIndex: bestIdx,
              steps: [
                `Áp dụng quy tắc tính đạo hàm${derivOrder === 2 ? ' cấp hai' : ''} cho $${exprStr}$:`,
                `Đạo hàm tìm được: $${dLatex}$ → khớp chính xác phương án ${choices[bestIdx].content}.`
              ]
            };
          }
        }
      }

      // Case C: Expression input (return simplified symbolic derivative LaTeX!)
      if (dLatex) {
        const steps = [
          `Hàm số đã cho: $f(${varName}) = ${exprStr}$.`,
          derivOrder === 2
            ? `Đạo hàm cấp một: $f'(${varName}) = ${astToLatex(simplifyAST(diffAST(baseAst, varName)))}$ → Đạo hàm cấp hai: $f''(${varName}) = ${dLatex}$.`
            : `Áp dụng công thức đạo hàm thu được: $f'(${varName}) = ${dLatex}$.`
        ];
        return {
          ok: true,
          action: 'input',
          latex: dLatex,
          plainNumeric: '',
          keystrokes: buildKeystrokes(dLatex),
          steps
        };
      }
    }

    return null;
  }

  // =========================================================================
  // 12. Main Toán 11 Question Dispatcher
  // =========================================================================
  function solveToan11Question(info = {}, slug = '') {
    const rawContent = String(info.rawQuestionContent || (info.candidates || [])[0] || info.plainText || '')
      .replace(/^\[\/\/\]:\s*\([^)]*\)\s*$/gm, '')
      .trim();
    if (!rawContent && !info.labelImage && !info.graphieData) return null;

    const choices = info.choices || [];
    const widgetType = info.widgetType || 'expression';
    const multipleSelect = Boolean(info.multipleSelect);

    const finalize = (plan) => {
      if (!plan || !plan.ok) return null;
      if (widgetType === 'radio' && plan.action === 'input') {
        if (choices.length >= 2) {
          const val = parseNumberLatex(plan.plainNumeric || plan.latex || '');
          if (Number.isFinite(val)) {
            const idx = matchNumericChoice(choices, val, 1e-2);
            if (idx !== -1) return { ...plan, action: multipleSelect ? 'multi_radio' : 'radio', choiceIndex: idx, choiceIndices: [idx] };
          }
        }
        return null;
      }
      return plan;
    };

    // Route by chapter hint first when slug is explicitly known, then cascade cleanly for Quizzes / Unit Tests / Course Challenge!
    const chOrder = [];
    if (['degrees_to_radians', 'unit-circle', 'unit-circle-with-radians', 'trig-values-of-6-4-and-3',
      'trig-identities-from-reflections-and-rotations', 'trigonometric-functions-of-special-angles',
      'solve-basic-sinusoidal-equations', 'solve-advanced-sinusoidal-equations'].includes(slug)) {
      chOrder.push('ch1');
    } else if (['arithmetic_sequences_1', 'explicit-formulas-for-arithmetic-sequences', 'recursive-formulas-for-arithmetic-sequences',
      'explicit-and-recursive-formulas-of-arithmetic-sequences', 'arithmetic_sequences_2', 'evaluating-basic-sigma-notation',
      'arithmetic_series', 'sequences-as-functions', 'recursive-formulas-for-geometric-sequences',
      'explicit-and-recursive-formulas-of-geometric-sequences', 'geometric_sequences_1',
      'extend-geometric-sequences-negatives-fractions', 'geometric_sequences_2', 'geometric-series-formula',
      'geometric-series--1', 'geometric-series'].includes(slug)) {
      chOrder.push('ch2');
    } else if (['mean-of-grouped-data', 'median-of-grouped-data', 'mode-of-grouped-data'].includes(slug)) {
      chOrder.push('ch3');
    } else if (slug === 'points_lines_and_planes' || slug === 'pythagorean-theorem-in-3d') {
      chOrder.push('ch47');
    } else if (['geometric-series-of-constants', 'find-limits-by-direct-substitution', 'identify-undefined-limits-by-direct-substitution',
      'conditions-for-using-direct-substitution', 'limits-intro', 'two-sided-limits-from-graphs',
      'limits-of-combined-functions-sums', 'limits-of-combined-functions-graphs', 'one-sided-limits-from-graphs',
      'limits-of-piecewise-functions', 'connecting-limits-and-graphical-behavior', 'limits-at-infinity-graphical',
      'limits-at-infinity-where-x-is-unbounded', 'limits-at-infinity-of-rational-functions-radicals',
      'limits-at-infinity-where-f-x--is-unbounded', 'unbounded-limits-graphical', 'infinite-limits-challenge',
      'selecting-procedures-for-calculating-limits-3', 'two-sided-limits-using-algebra', 'limits_2',
      'selecting-procedures-for-calculating-limits-2', 'continuous-functions', 'analyze-continuity-at-a-point-graphically',
      'continuity-at-a-point-algebraic', 'continuous-functions--graphs'].includes(slug)) {
      chOrder.push('ch5');
    } else if (['understanding-fractional-exponents', 'exponents_3', 'manipulating-fractional-exponents',
      'properties-of-integer-exponents', 'exponent_rules', 'powers-of-powers-int-exp',
      'simplify-radicals-and-exponentials', 'exponents_4', 'rational-exp-prop-challenge',
      'logarithms_2', 'logarithms_1', 'logarithms_1.5',
      'rewrite-logarithmic-expressions-using-the-change-of-base-rule', 'evaluate-logarithms-using-the-change-of-base-rule',
      'exponential-vs-linear-growth-warmup', 'understanding-linear-and-exponential-models',
      'exponential-expressions-word-problems-algebraic', 'graphs-of-exponentials-and-logarithms',
      'understanding-logs-as-inverse-exponentials',
      'solve-exponential-equations-using-properties-of-exponents--basic-',
      'solve-exponential-equations-using-properties-of-exponents-advanced',
      'using-logarithms-to-solve-exponential-equations', 'solve-exponential-equations-using-logarithms-base-2'].includes(slug)) {
      chOrder.push('ch6');
    } else if (['describing-subsets-of-sample-spaces', 'two-way-tables-venn-diagrams-probability',
      'adding-probability', 'independent_probability'].includes(slug)) {
      chOrder.push('ch8');
    } else if (TOAN_11_SLUGS.has(slug)) {
      chOrder.push('ch9');
    }

    // Add all remaining modules for Quiz / Unit Test / Course Challenge cross-chapter detection
    for (const k of ['ch3', 'ch8', 'ch5', 'ch9', 'ch2', 'ch1', 'ch6', 'ch47']) {
      if (!chOrder.includes(k)) chOrder.push(k);
    }

    for (const key of chOrder) {
      let res = null;
      if (key === 'ch1') res = solveCh1Trigonometry(rawContent, choices, multipleSelect, slug, widgetType, info);
      else if (key === 'ch2') res = solveCh2SequencesAndSeries(rawContent, choices, slug, widgetType);
      else if (key === 'ch3') res = solveCh3GroupedStatistics(rawContent, choices, slug, widgetType);
      else if (key === 'ch47') res = solveCh4AndCh7Geometry3D(rawContent, choices, multipleSelect, slug, widgetType, info);
      else if (key === 'ch5') res = solveCh5LimitsAndContinuity(rawContent, choices, multipleSelect, slug, widgetType, info);
      else if (key === 'ch6') res = solveCh6ExponentialsAndLogs(rawContent, choices, multipleSelect, slug, widgetType, info);
      else if (key === 'ch8') res = solveCh8ProbabilityRules(rawContent, choices, slug, widgetType, multipleSelect, info);
      else if (key === 'ch9') res = solveCh9Derivatives(rawContent, choices, slug, widgetType, info);
      const fin = finalize(res);
      if (fin) return fin;
    }

    return null;
  }

  const KAVSolverToan11 = {
    TOAN_11_SLUGS,
    isToan11Slug,
    normT11Latex,
    parseLatexToAST,
    evalAST,
    evalExprT11,
    diffAST,
    simplifyAST,
    astToLatex,
    parseSingleGraphAlt,
    queryGraphAtX,
    solveToan11Question
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVSolverToan11;
  }
  root.KAVSolverToan11 = KAVSolverToan11;
})(typeof globalThis !== 'undefined' ? globalThis : window);
