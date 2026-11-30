/**
 * KAV Auto Study v6.0 - Complete Toán 12 Master Solver & Step-by-Step Engine
 * Covers all 25 exercises, 5 quizzes, and 3 unit tests + course challenge in Khan Academy Vietnam "Toán lớp 12":
 *  - Ch1: Critical points (zeros, corners, cusps, odd vertical tangents, counts, single & multi-select),
 *         Local extrema (single, multi-select, numeric, given f'(x)),
 *         Global extrema on [a,b] (EVT + continuity) & natural domain / R (boundaries, asymptotes),
 *         Monotonicity ("đồng biến" / "nghịch biến") from f(x) or f'(x).
 *  - Ch3: Exact symbolic Puiseux/Laurent/Trig/Exp/Ln antiderivatives (products, quotients, radicals, 1/e^x, sin/c),
 *         Initial-Value Problems f'(x)->f(a), Definite & Piecewise integrals (exact corner/jump splitting),
 *         Adjacent integral properties (multi-function, linear combinations, constants, reversed bounds, graphie geometry),
 *         Area between curves (2 or 3+ intersections, dx & dy) & Volumes of known cross-sections (dx & dy, exact symbolic).
 *  - Ch4: Compound event verbal/symbolic interpretation (∩, ∪, |, A^C, \overline{A}),
 *         5-part & 1-part Independence (52-card deck, dice, coins, two-way Markdown tables, symbolic & word probs),
 *         Sequential draws with/without replacement (ordered, same color, different colors, 3+ draws, card draws),
 *         Conditional probability (two-way tables, 2- & 3-number word problems, symbolic),
 *         General multiplication (multi-stage, exact BigInt half-up rounding), Total Probability & Bayes' Theorem.
 */
(function (root) {
  'use strict';

  // =========================================================================
  // 1. Exact BigInt Rational Fraction & Half-Up Decimal Rounding
  // =========================================================================
  function bigAbs(a) {
    return a < 0n ? -a : a;
  }

  function bigGcd(a, b) {
    a = bigAbs(a);
    b = bigAbs(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  class Frac {
    constructor(num, den = 1n) {
      let n = BigInt(num);
      let d = BigInt(den);
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) {
        n = -n;
        d = -d;
      }
      if (n === 0n) {
        this.n = 0n;
        this.d = 1n;
      } else {
        const g = bigGcd(n, d);
        this.n = n / g;
        this.d = d / g;
      }
    }

    static fromNumberString(str) {
      const s = String(str).trim().replace(/\{,\}/g, '.').replace(',', '.');
      if (!s.includes('.')) return new Frac(BigInt(s), 1n);
      const [intPart, decPart] = s.split('.');
      const scale = 10n ** BigInt(decPart.length);
      const sign = s.startsWith('-') ? -1n : 1n;
      const absInt = BigInt(intPart.replace(/^[+-]/, '') || '0');
      const absDec = BigInt(decPart || '0');
      return new Frac(sign * (absInt * scale + absDec), scale);
    }

    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) {
      if (o.n === 0n) throw new Error('Division by zero');
      return new Frac(this.n * o.d, this.d * o.n);
    }
    neg() { return new Frac(-this.n, this.d); }
    abs() { return new Frac(bigAbs(this.n), this.d); }
    isZero() { return this.n === 0n; }
    isNegative() { return this.n < 0n; }
    isInteger() { return this.d === 1n; }
    equals(o) { return this.n === o.n && this.d === o.d; }
    toNumber() { return Number(this.n) / Number(this.d); }
    key() { return `${this.n}/${this.d}`; }
    toPlainFraction() {
      return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`;
    }
    toTerminatingDecimalOrFraction(maxScalePower = 4) {
      if (this.d === 1n) return `${this.n}`;
      const scale = 10n ** BigInt(maxScalePower);
      if (scale % this.d === 0n) {
        const scaled = bigAbs(this.n) * (scale / this.d);
        const intPart = scaled / scale;
        const remPart = (scaled % scale).toString().padStart(maxScalePower, '0').replace(/0+$/, '');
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

  /**
   * Exact half-up decimal rounding on BigInt rationals (avoids IEEE-754 0.7*0.35 = 0.24499999999999997 bug!).
   */
  function roundFracHalfUp(frac, decimals) {
    const d = Math.max(0, Number(decimals) || 0);
    const scale = 10n ** BigInt(d);
    const absN = bigAbs(frac.n);
    const roundedScaled = (2n * absN * scale + frac.d) / (2n * frac.d);
    if (roundedScaled === 0n) return '0';
    const sign = frac.isNegative() ? '-' : '';
    if (d === 0) return `${sign}${roundedScaled.toString()}`;
    const intPart = roundedScaled / scale;
    const decPart = (roundedScaled % scale).toString().padStart(d, '0').replace(/0+$/, '');
    return decPart ? `${sign}${intPart.toString()}.${decPart}` : `${sign}${intPart.toString()}`;
  }

  function roundNumberHalfUp(val, decimals) {
    if (!Number.isFinite(val)) return '0';
    const exact = floatToFrac(val, 200000, 1e-11);
    if (exact) return roundFracHalfUp(exact, decimals);
    const d = Math.max(0, Number(decimals) || 0);
    const factor = 10 ** d;
    const sign = val < 0 ? -1 : 1;
    const r = (sign * Math.round((Math.abs(val) + 1e-12) * factor)) / factor;
    return Number(r.toFixed(d)).toString();
  }

  /**
   * Detect rounding precision requested in Vietnamese prompt.
   */
  function detectRoundingDecimals(rawText) {
    if (!rawText) return null;
    const lower = String(rawText).toLowerCase();
    if (
      lower.includes('hàng phần mười') ||
      lower.includes('chữ số thập phân thứ nhất') ||
      lower.includes('1 chữ số thập phân') ||
      lower.includes('một chữ số thập phân')
    ) {
      return 1;
    }
    if (
      lower.includes('hàng phần trăm') ||
      lower.includes('chữ số thập phân thứ hai') ||
      lower.includes('2 chữ số thập phân') ||
      lower.includes('hai chữ số thập phân')
    ) {
      return 2;
    }
    if (
      lower.includes('hàng phần nghìn') ||
      lower.includes('chữ số thập phân thứ ba') ||
      lower.includes('3 chữ số thập phân') ||
      lower.includes('ba chữ số thập phân')
    ) {
      return 3;
    }
    if (lower.includes('hàng đơn vị') || lower.includes('số nguyên gần nhất')) {
      return 0;
    }
    return null;
  }

  /**
   * Continued-fraction approximation: converts float -> exact Frac(p, q) if within tol.
   */
  function floatToFrac(val, maxDen = 5000, tol = 1e-7) {
    if (!Number.isFinite(val)) return null;
    if (Math.abs(val) < tol) return new Frac(0n, 1n);
    const sign = val < 0 ? -1 : 1;
    let x = Math.abs(val);
    let p0 = 0, q0 = 1, p1 = 1, q1 = 0;
    for (let iter = 0; iter < 30; iter++) {
      const a = Math.floor(x);
      const p2 = a * p1 + p0;
      const q2 = a * q1 + q0;
      if (q2 > maxDen) break;
      if (Math.abs(Math.abs(val) - p2 / q2) <= tol) {
        return new Frac(BigInt(sign * p2), BigInt(q2));
      }
      p0 = p1; q0 = q1;
      p1 = p2; q1 = q2;
      const rem = x - a;
      if (rem < 1e-12) break;
      x = 1 / rem;
    }
    return null;
  }

  function pushChars(arr, str) {
    for (const ch of String(str)) arr.push(ch);
  }

  function fracToKeystrokes(frac) {
    const keys = [];
    if (frac.isNegative()) keys.push('-');
    const a = bigAbs(frac.n).toString();
    const b = frac.d.toString();
    pushChars(keys, a);
    if (frac.d !== 1n) {
      keys.push('/');
      pushChars(keys, b);
      keys.push('ArrowRight');
    }
    return keys;
  }

  // =========================================================================
  // 2. Universal LaTeX Expression Compiler & Piecewise Gauss-Legendre Integrator
  // =========================================================================
  function findBalancedGroup(str, openIdx, openChar = '{', closeChar = '}') {
    if (str[openIdx] !== openChar) return null;
    let depth = 0;
    for (let i = openIdx; i < str.length; i++) {
      if (str[i] === openChar && str[i - 1] !== '\\') depth++;
      else if (str[i] === closeChar && str[i - 1] !== '\\') {
        depth--;
        if (depth === 0) {
          return { content: str.slice(openIdx + 1, i), endIdx: i + 1 };
        }
      }
    }
    return null;
  }

  function readLatexAtom(str, startIdx) {
    let i = startIdx;
    while (i < str.length && str[i] === ' ') i++;
    if (i >= str.length) return null;
    if (str[i] === '{') {
      const grp = findBalancedGroup(str, i, '{', '}');
      if (!grp) return null;
      return { content: grp.content, endIdx: grp.endIdx };
    }
    if (str[i] === '\\') {
      let j = i + 1;
      while (j < str.length && /[a-zA-Z]/.test(str[j])) j++;
      if (j > i + 1) return { content: str.slice(i, j), endIdx: j };
    }
    return { content: str[i], endIdx: i + 1 };
  }

  function normalizeShorthandFracs(str) {
    if (!str || !str.includes('\\frac')) return str;
    let s = str;
    let out = '';
    let i = 0;
    while (i < s.length) {
      if (s.startsWith('\\frac', i) && !/[a-zA-Z]/.test(s[i + 5] || '')) {
        const a1 = readLatexAtom(s, i + 5);
        if (a1) {
          const a2 = readLatexAtom(s, a1.endIdx);
          if (a2) {
            out += `\\frac{${normalizeShorthandFracs(a1.content)}}{${normalizeShorthandFracs(a2.content)}}`;
            i = a2.endIdx;
            continue;
          }
        }
      }
      out += s[i++];
    }
    return out;
  }

  function cleanLatex(raw) {
    if (!raw) return '';
    let s = String(raw)
      .replace(/\u2212/g, '-')
      .replace(/[\u2018\u2019\u2032]/g, "'")
      .replace(/\u222b/g, '\\int ')
      .replace(/\u00b7|\u22c5|\u00d7/g, '*')
      .replace(/\\%/g, '%')
      .replace(/~/g, ' ')
      .replace(/\\gt(?![a-zA-Z])/g, '>')
      .replace(/\\lt(?![a-zA-Z])/g, '<')
      .replace(/(\d)\s*\{\s*,\s*\}\s*(\d)/g, '$1.$2')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\\displaystyle|\\textstyle|\\scriptstyle|\\large|\\Large|\\LARGE|\\huge|\\Huge|\\small|\\footnotesize|\\tiny|\\normalsize/g, ' ')
      .replace(/\\dfrac|\\tfrac|\\cfrac/g, '\\frac')
      .replace(/[\u2223\u2758\uFF5C]/g, '|')
      .replace(/\\text\s*\{\s*\|\s*\}/g, '|')
      .replace(/\\(?:text|mathrm|operatorname|mathit|mathbf)\s*\{\s*(sin|cos|tan|cot|ln|log|sec|csc)\s*\}/g, '\\$1')
      .replace(/\\(?:lvert|rvert|vert|mid)(?![a-zA-Z])/g, '|')
      .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr|big|Big|bigg|Bigg)\s*\|/g, '|')
      .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr|big|Big|bigg|Bigg)\s*([()[\]{}.])/g, (_, ch) =>
        ch === '.' ? '' : ch
      )
      .replace(/\\(?:left|right)\s*\\([{}])/g, '$1')
      .replace(/\\(?:,|;|!|:|quad|qquad|enspace|thinspace|medspace|thickspace)\b/g, ' ')
      .replace(/\\,|\\;|\\:|\\ /g, ' ')
      .replace(/\\!/g, '')
      .replace(/\\(?:mathrm|text|operatorname|mathit|mathbf)\s*\{\s*d\s*\}/g, 'd')
      .replace(/\\(?:mathrm|text|operatorname|mathit|mathbf)\s*\{\s*d([a-zA-Z])\s*\}/g, 'd$1')
      .replace(/\\cdot\b|\\times\b/g, '*')
      .replace(/\\div\b/g, '/')
      .replace(/\s+/g, ' ')
      .trim();

    // Expand shorthand fractions like \frac13, \frac x4, \frac{\pi}2, \frac1\pi
    s = normalizeShorthandFracs(s);

    // Unwrap nested superscripts like x^{^{\frac{1}{3}}} -> x^{\frac{1}{3}}
    for (let k = 0; k < 4 && /\^\s*\{\s*\^/.test(s); k++) {
      let idx = s.search(/\^\s*\{\s*\^/);
      if (idx === -1) break;
      const openBrace = s.indexOf('{', idx);
      const grp = findBalancedGroup(s, openBrace, '{', '}');
      if (!grp) break;
      const inner = grp.content.trim().replace(/^\^\s*/, '');
      const wrapped = inner.startsWith('{') && inner.endsWith('}') ? inner : `{${inner}}`;
      s = `${s.slice(0, idx)}^${wrapped}${s.slice(grp.endIdx)}`;
    }

    return s.replace(/\s+/g, ' ').trim();
  }

  /**
   * Converts arbitrary mathematical LaTeX expression into an executable JS function (varsObj) => number.
   * Supports \frac, \sqrt[n]{x}, |x|, \sin, \cos, \tan, \cot, \sec, \csc, \ln, \log, \exp, \pi, e, powers,
   * implicit multiplication, and optional user-defined functions customFns (e.g. { f: (x)=>..., g: (x)=>... }).
   */
  function compileGeneralMathFn(rawLatex, allowedVars = ['x', 'y', 't', 'u', 'v', 's', 'r', 'k', 'n'], customFns = {}) {
    let s = cleanLatex(rawLatex)
      .replace(/^\$+/, '')
      .replace(/\$+$/, '')
      .trim();

    if (!s) throw new Error('Empty expression');

    let guard = 0;
    while (guard++ < 100) {
      const fracIdx = s.indexOf('\\frac');
      if (fracIdx !== -1) {
        let cur = fracIdx + 5;
        while (s[cur] === ' ') cur++;
        const g1 = findBalancedGroup(s, cur, '{', '}');
        if (!g1) break;
        cur = g1.endIdx;
        while (s[cur] === ' ') cur++;
        const g2 = findBalancedGroup(s, cur, '{', '}');
        if (!g2) break;
        s = `${s.slice(0, fracIdx)}((${g1.content})/(${g2.content}))${s.slice(g2.endIdx)}`;
        continue;
      }

      const logBaseM = s.match(/\\log\s*_\s*/);
      if (logBaseM) {
        const logIdx = logBaseM.index;
        let cur = logIdx + logBaseM[0].length;
        const baseAtom = readLatexAtom(s, cur);
        if (baseAtom) {
          cur = baseAtom.endIdx;
          while (s[cur] === ' ') cur++;
          let argStr = null;
          let argEnd = cur;
          if (s[cur] === '(') {
            const gp = findBalancedGroup(s, cur, '(', ')');
            if (gp) { argStr = gp.content; argEnd = gp.endIdx; }
          } else {
            const argAtom = readLatexAtom(s, cur);
            if (argAtom) { argStr = argAtom.content; argEnd = argAtom.endIdx; }
          }
          if (argStr !== null) {
            s = `${s.slice(0, logIdx)} __logBase(${argStr}, ${baseAtom.content})${s.slice(argEnd)}`;
            continue;
          }
        }
      }

      const sqrtIdx = s.indexOf('\\sqrt');
      if (sqrtIdx !== -1) {
        let cur = sqrtIdx + 5;
        while (s[cur] === ' ') cur++;
        let deg = '2';
        if (s[cur] === '[') {
          const gb = findBalancedGroup(s, cur, '[', ']');
          if (!gb) break;
          deg = gb.content;
          cur = gb.endIdx;
          while (s[cur] === ' ') cur++;
        }
        const gr = findBalancedGroup(s, cur, '{', '}');
        if (gr) {
          s =
            deg === '2'
              ? `${s.slice(0, sqrtIdx)} Math.sqrt(${gr.content})${s.slice(gr.endIdx)}`
              : `${s.slice(0, sqrtIdx)} __nthRoot(${gr.content}, ${deg})${s.slice(gr.endIdx)}`;
          continue;
        } else {
          const mTok = s.slice(cur).match(/^[a-zA-Z0-9]+/);
          if (mTok) {
            s =
              deg === '2'
                ? `${s.slice(0, sqrtIdx)} Math.sqrt(${mTok[0]})${s.slice(cur + mTok[0].length)}`
                : `${s.slice(0, sqrtIdx)} __nthRoot(${mTok[0]}, ${deg})${s.slice(cur + mTok[0].length)}`;
            continue;
          }
        }
      }
      break;
    }

    const varSet = new Set(allowedVars);
    const customFnMap = customFns || {};
    const tokens = [];
    let i = 0;
    let barDepth = 0;

    while (i < s.length) {
      const ch = s[i];
      if (ch === ' ') { i++; continue; }
      if (ch === '%') {
        tokens.push({ type: 'OP', val: '/' }, { type: 'NUM', val: 100 });
        i++;
        continue;
      }
      if (ch === '|') {
        const prev = tokens[tokens.length - 1];
        const canClose =
          barDepth > 0 &&
          prev &&
          (prev.type === 'NUM' || prev.type === 'VAR' || prev.type === 'CONST' || prev.type === 'RPAREN');
        if (canClose) {
          tokens.push({ type: 'RPAREN' });
          barDepth--;
        } else {
          tokens.push({ type: 'FN', val: 'abs' }, { type: 'LPAREN' });
          barDepth++;
        }
        i++;
        continue;
      }
      if ('+-*/^'.includes(ch)) {
        tokens.push({ type: 'OP', val: ch });
        i++;
        continue;
      }
      if (ch === '(' || ch === '{' || ch === '[') {
        tokens.push({ type: 'LPAREN' });
        i++;
        continue;
      }
      if (ch === ')' || ch === '}' || ch === ']') {
        tokens.push({ type: 'RPAREN' });
        i++;
        continue;
      }
      if (ch === ',') {
        tokens.push({ type: 'COMMA' });
        i++;
        continue;
      }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(s[i + 1] || ''))) {
        let num = '';
        while (i < s.length && (/\d/.test(s[i]) || s[i] === '.')) num += s[i++];
        tokens.push({ type: 'NUM', val: Number(num) });
        continue;
      }
      if (ch === '\\') {
        let cmd = '';
        i++;
        while (i < s.length && /[a-zA-Z]/.test(s[i])) cmd += s[i++];
        if (cmd === 'pi') {
          tokens.push({ type: 'CONST', val: Math.PI });
        } else if (cmd === 'infty') {
          tokens.push({ type: 'CONST', val: Infinity });
        } else if (['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'ln', 'log', 'exp'].includes(cmd)) {
          tokens.push({ type: 'FN', val: cmd });
        } else {
          throw new Error(`Unknown LaTeX cmd \\${cmd}`);
        }
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        const rest = s.slice(i);
        const fnMatch = rest.match(/^(Math\.sqrt|__nthRoot|__logBase|arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|ln|log|exp)\b/);
        if (fnMatch) {
          const fnName = fnMatch[1] === 'Math.sqrt' ? 'sqrt' : fnMatch[1];
          tokens.push({ type: 'FN', val: fnName });
          i += fnMatch[1].length;
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(customFnMap, ch)) {
          let look = i + 1;
          while (s[look] === ' ') look++;
          if (s[look] === '(') {
            tokens.push({ type: 'CUSTOM_FN', val: ch, fn: customFnMap[ch] });
            i++;
            continue;
          }
        }
        if (ch === 'e' && !varSet.has('e')) {
          tokens.push({ type: 'CONST', val: Math.E });
          i++;
          continue;
        }
        if (varSet.has(ch)) {
          tokens.push({ type: 'VAR', val: ch });
          i++;
          continue;
        }
        throw new Error(`Unknown symbol '${ch}'`);
      }
      throw new Error(`Unexpected char '${ch}'`);
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function canImplicitMul(tok) {
      if (!tok) return false;
      return (
        tok.type === 'NUM' ||
        tok.type === 'VAR' ||
        tok.type === 'CONST' ||
        tok.type === 'FN' ||
        tok.type === 'CUSTOM_FN' ||
        tok.type === 'LPAREN'
      );
    }

    function parseE() {
      let left = parseT();
      while (peek() && peek().type === 'OP' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const right = parseT();
        const prevLeft = left;
        left = op === '+' ? (env) => prevLeft(env) + right(env) : (env) => prevLeft(env) - right(env);
      }
      return left;
    }

    function parseT() {
      let left = parseU();
      while (peek()) {
        const t = peek();
        if (t.type === 'OP' && (t.val === '*' || t.val === '/')) {
          consume();
          const right = parseU();
          const prevLeft = left;
          left = t.val === '*' ? (env) => prevLeft(env) * right(env) : (env) => prevLeft(env) / right(env);
        } else if (canImplicitMul(t)) {
          const right = parseU();
          const prevLeft = left;
          left = (env) => prevLeft(env) * right(env);
        } else {
          break;
        }
      }
      return left;
    }

    function parseU() {
      if (peek() && peek().type === 'OP' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const inner = parseU();
        return op === '-' ? (env) => -inner(env) : inner;
      }
      return parseP();
    }

    function parseP() {
      let base = parseA();
      if (peek() && peek().type === 'OP' && peek().val === '^') {
        consume();
        const exp = parseU();
        const prevBase = base;
        base = (env) => {
          const bVal = prevBase(env);
          const eVal = exp(env);
          if (bVal < 0) {
            const f = floatToFrac(eVal, 21, 1e-7);
            if (f && f.d % 2n === 1n) {
              const root = -Math.pow(-bVal, 1 / Number(f.d));
              return Math.pow(root, Number(f.n));
            }
          }
          return Math.pow(bVal, eVal);
        };
      }
      return base;
    }

    function applyMathFn(name, argVal, arg2Val) {
      switch (name) {
        case 'sqrt': return Math.sqrt(argVal);
        case '__nthRoot':
          return argVal < 0 && Math.abs(arg2Val % 2) === 1
            ? -Math.pow(-argVal, 1 / arg2Val)
            : Math.pow(argVal, 1 / arg2Val);
        case '__logBase':
          return Math.log(argVal) / Math.log(arg2Val);
        case 'abs': return Math.abs(argVal);
        case 'sin': return Math.sin(argVal);
        case 'cos': return Math.cos(argVal);
        case 'tan': return Math.tan(argVal);
        case 'cot': return 1 / Math.tan(argVal);
        case 'sec': return 1 / Math.cos(argVal);
        case 'csc': return 1 / Math.sin(argVal);
        case 'arcsin': return Math.asin(argVal);
        case 'arccos': return Math.acos(argVal);
        case 'arctan': return Math.atan(argVal);
        case 'ln': return Math.log(argVal);
        case 'log': return Math.log10(argVal);
        case 'exp': return Math.exp(argVal);
        default: return NaN;
      }
    }

    function parseA() {
      const t = peek();
      if (!t) throw new Error('Unexpected end');
      if (t.type === 'NUM' || t.type === 'CONST') {
        consume();
        return () => t.val;
      }
      if (t.type === 'VAR') {
        consume();
        return (env) => (env && t.val in env ? env[t.val] : NaN);
      }
      if (t.type === 'LPAREN') {
        consume();
        const inner = parseE();
        if (peek() && peek().type === 'RPAREN') consume();
        return inner;
      }
      if (t.type === 'CUSTOM_FN') {
        const cTok = consume();
        let fnPower = null;
        if (peek() && peek().type === 'OP' && peek().val === '^') {
          consume();
          fnPower = parseA();
        }
        let arg = () => NaN;
        if (peek() && peek().type === 'LPAREN') {
          consume();
          arg = parseE();
          if (peek() && peek().type === 'RPAREN') consume();
        }
        return (env) => {
          const val = cTok.fn(arg(env));
          return fnPower ? Math.pow(val, fnPower(env)) : val;
        };
      }
      if (t.type === 'FN') {
        const fnName = consume().val;
        let fnPower = null;
        if (peek() && peek().type === 'OP' && peek().val === '^') {
          consume();
          fnPower = parseA();
        }
        let arg1 = null;
        let arg2 = null;
        if (peek() && peek().type === 'LPAREN') {
          consume();
          arg1 = parseE();
          if (peek() && peek().type === 'COMMA') {
            consume();
            arg2 = parseE();
          }
          if (peek() && peek().type === 'RPAREN') consume();
        } else {
          arg1 = parseP();
        }
        return (env) => {
          const val = applyMathFn(fnName, arg1(env), arg2 ? arg2(env) : undefined);
          return fnPower ? Math.pow(val, fnPower(env)) : val;
        };
      }
      throw new Error(`Unexpected token ${t.type}`);
    }

    const compiled = parseE();
    if (pos < tokens.length) throw new Error('Trailing tokens');
    return compiled;
  }

  function evalConstantLatex(rawLatex) {
    const s = cleanLatex(rawLatex);
    if (/^-\s*\\infty$/.test(s)) return -Infinity;
    if (/^\+?\s*\\infty$/.test(s)) return Infinity;
    const fn = compileGeneralMathFn(rawLatex, []);
    return fn({});
  }

  // 8-point Gauss-Legendre quadrature
  const GL_NODES = [
    -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
     0.1834346424956498,  0.525532409916329,   0.7966664774136267,  0.9602898564975363
  ];
  const GL_WEIGHTS = [
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362,
    0.362683783378362,  0.3137066458778873, 0.2223810344533745, 0.1012285362903763
  ];

  function numericIntegrate(fn, a, b, panels = 40) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    if (Math.abs(b - a) < 1e-14) return 0;
    const sign = b >= a ? 1 : -1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const span = hi - lo;
    // Quintic endpoint clustering map phi(t) = t^3*(10 - 15*t + 6*t^2), phi'(t) = 30*t^2*(1 - t)^2 on [0, 1].
    // Smooths algebraic endpoint singularities (sqrt(x), x^(1/4), x^(1/3), sqrt(r^2 - x^2)) to ~1e-15 accuracy!
    const step = 1 / panels;
    let total = 0;

    for (let i = 0; i < panels; i++) {
      const t0 = i * step;
      const mid = t0 + 0.5 * step;
      const half = 0.5 * step;
      let sub = 0;
      for (let k = 0; k < 8; k++) {
        const t = mid + half * GL_NODES[k];
        const t2 = t * t;
        const omt = 1 - t;
        const phi = t2 * t * (10 - 15 * t + 6 * t2);
        const dphi = 30 * t2 * omt * omt;
        const x = lo + span * phi;
        const y = fn(x);
        if (!Number.isFinite(y)) return NaN;
        sub += GL_WEIGHTS[k] * y * dphi;
      }
      total += half * sub;
    }
    return sign * span * total;
  }

  /**
   * Piecewise Gauss-Legendre integration splitting at 0 and C^0 corners / jump discontinuities for ~1e-15 accuracy.
   */
  function piecewiseSmoothIntegrate(fn, a, b, breakpoints = [], panelsPerSeg = 36) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    if (Math.abs(b - a) < 1e-14) return 0;
    const sign = b >= a ? 1 : -1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);

    const rawBps = [0, ...(breakpoints || [])];
    const interior = rawBps
      .filter((p) => Number.isFinite(p) && p > lo + 1e-10 && p < hi - 1e-10)
      .sort((x, y) => x - y);

    const pts = [lo];
    for (const p of interior) {
      if (Math.abs(p - pts[pts.length - 1]) > 1e-9) pts.push(p);
    }
    pts.push(hi);

    let sum = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const seg = numericIntegrate(fn, pts[i], pts[i + 1], panelsPerSeg);
      if (!Number.isFinite(seg)) return NaN;
      sum += seg;
    }
    return sign * sum;
  }

  /**
   * Extract roots of |inner| subexpressions on [lo, hi] so |x - c| corners are split cleanly.
   */
  function extractAbsBreakpoints(rawLatex, variable, lo, hi) {
    const cleaned = cleanLatex(rawLatex);
    if (!cleaned.includes('|')) return [];
    const bps = [];
    const matches = Array.from(cleaned.matchAll(/\|([^|]+)\|/g));
    for (const m of matches) {
      try {
        const subFn = compileGeneralMathFn(m[1], [variable]);
        const roots = findRootsOnInterval((x) => subFn({ [variable]: x }), lo, hi, 1200);
        bps.push(...roots);
      } catch (_) {}
    }
    return bps;
  }

  /**
   * Formats a numeric result into exact symbolic LaTeX + keystrokes if it matches:
   * - Rational p/q
   * - Rational * (\pi, \sqrt{2}, \sqrt{3}, e, e^2, 1/e, \ln k)
   * - Affine r0 + r1 * (\pi, \sqrt{2}, \sqrt{3}, e, e^2, 1/e, \ln k) when contextually relevant
   */
  function numberToExactSymbolic(val, allowDecimalFallback = false, decimals = 3, hintContext = '') {
    if (!Number.isFinite(val)) return null;

    // 1. Pure rational p/q
    const r = floatToFrac(val, 1200, 1e-9);
    if (r) {
      return {
        value: val,
        latex: r.toLatex(),
        plainNumeric: r.toPlainFraction(),
        keystrokes: fracToKeystrokes(r)
      };
    }

    const ctx = String(hintContext || '');
    const hasExpCtx = !ctx || /\be\b|exp/.test(ctx);
    const hasLogCtx =
      !ctx ||
      /\\ln|\bln\b|\/.*[a-zA-Z]|\\frac\s*\{[^}]*\}\s*\{[^}]*[a-zA-Z]|\^\{\s*-1\s*\}|[a-zA-Z]\s*\^\s*-1/.test(ctx);

    const specials = [
      { factor: Math.PI, tex: '\\pi', keys: ['p', 'i'], allowAffine: true, maxDen: 2000 },
      { factor: Math.sqrt(3), tex: '\\sqrt{3}', keys: ['s', 'q', 'r', 't', '3', 'ArrowRight'], allowAffine: true, maxDen: 2000 },
      { factor: Math.sqrt(2), tex: '\\sqrt{2}', keys: ['s', 'q', 'r', 't', '2', 'ArrowRight'], allowAffine: true, maxDen: 2000 },
      { factor: Math.sqrt(5), tex: '\\sqrt{5}', keys: ['s', 'q', 'r', 't', '5', 'ArrowRight'], allowAffine: false, maxDen: 600 }
    ];

    if (hasExpCtx) {
      specials.push(
        { factor: Math.E, tex: 'e', keys: ['e'], allowAffine: true, maxDen: 240 },
        { factor: Math.E * Math.E, tex: 'e^{2}', keys: ['e', '^', '2', 'ArrowRight'], allowAffine: true, maxDen: 240 },
        { factor: 1 / Math.E, tex: '\\frac{1}{e}', keys: ['1', '/', 'e', 'ArrowRight'], allowAffine: true, isUnitFracDen: 'e', maxDen: 240 },
        { factor: 1 / (Math.E * Math.E), tex: 'e^{-2}', keys: ['e', '^', '(', '-', '2', ')', 'ArrowRight'], allowAffine: true, maxDen: 240 }
      );
    }

    if (hasLogCtx) {
      for (const k of [2, 3, 5, 6, 7, 10]) {
        const ks = String(k).split('');
        specials.push({
          factor: Math.log(k),
          tex: `\\ln\\left(${k}\\right)`,
          keys: ['l', 'n', '(', ...ks, ')'],
          allowAffine: true,
          maxDen: 240
        });
      }
    }

    function formatScaledSpecial(qFrac, sp) {
      let latex = '';
      const keys = [];
      if (qFrac.isNegative()) {
        latex += '-';
        keys.push('-');
      }
      const absQ = qFrac.abs();
      if (sp.isUnitFracDen) {
        const denTex = absQ.d === 1n ? sp.isUnitFracDen : `${absQ.d.toString()}${sp.isUnitFracDen}`;
        latex += `\\frac{${absQ.n.toString()}}{${denTex}}`;
        pushChars(keys, absQ.n.toString());
        keys.push('/');
        if (absQ.d !== 1n) pushChars(keys, absQ.d.toString());
        pushChars(keys, sp.isUnitFracDen);
        keys.push('ArrowRight');
        return { latex, keys };
      }
      if (absQ.d === 1n) {
        if (absQ.n !== 1n) {
          latex += absQ.n.toString();
          pushChars(keys, absQ.n.toString());
        }
        latex += sp.tex;
        keys.push(...sp.keys);
      } else {
        latex += `\\frac{${absQ.n === 1n ? '' : absQ.n.toString()}${sp.tex}}{${absQ.d.toString()}}`;
        if (absQ.n !== 1n) pushChars(keys, absQ.n.toString());
        keys.push(...sp.keys, '/');
        pushChars(keys, absQ.d.toString());
        keys.push('ArrowRight');
      }
      return { latex, keys };
    }

    // 2. Pure multiple q * special
    for (const sp of specials) {
      const q = floatToFrac(val / sp.factor, sp.maxDen || 240, 1e-9);
      if (q && !q.isZero()) {
        const fmt = formatScaledSpecial(q, sp);
        return {
          value: val,
          latex: fmt.latex,
          plainNumeric: roundNumberHalfUp(val, decimals),
          keystrokes: fmt.keys
        };
      }
    }

    // 3. Affine combination r0 + r1 * special (e.g. e - 1, 2e^2 - 2, 2\pi - 6, 3\ln(2) - 1)
    if (ctx) {
      for (const sp of specials) {
        if (!sp.allowAffine) continue;
        for (let den = 1; den <= 12; den++) {
          for (let num = -16; num <= 16; num++) {
            if (num === 0 || Number(bigGcd(BigInt(Math.abs(num)), BigInt(den))) !== 1) continue;
            const r1 = new Frac(BigInt(num), BigInt(den));
            const rem = val - (num / den) * sp.factor;
            const r0 = floatToFrac(rem, 24, 1e-10);
            if (r0 && !r0.isZero()) {
              const spPart = formatScaledSpecial(r1, sp);
              let latex = spPart.latex;
              const keys = [...spPart.keys];
              if (r0.isNegative()) {
                latex += r0.toLatex();
                keys.push(...fracToKeystrokes(r0));
              } else {
                latex += `+${r0.toLatex()}`;
                keys.push('+', ...fracToKeystrokes(r0));
              }
              return {
                value: val,
                latex,
                plainNumeric: roundNumberHalfUp(val, decimals),
                keystrokes: keys
              };
            }
          }
        }
      }
    }

    if (allowDecimalFallback) {
      const rounded = roundNumberHalfUp(val, decimals);
      return {
        value: val,
        latex: rounded,
        plainNumeric: rounded,
        keystrokes: rounded.split('')
      };
    }
    return null;
  }

  // =========================================================================
  // 3. Symbolic Power / Trig / Exp / Ln Indefinite & Definite Integrator
  // =========================================================================
  function extractIntegralSpec(rawLatex) {
    let source = String(rawLatex || '');
    // If embedded inside prose with $...$, extract the math span containing \int!
    const mathSpans = Array.from(source.matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    const intSpan = mathSpans.find((sp) => sp.includes('\\int') || sp.includes('\u222b'));
    if (intSpan) source = intSpan;

    const s = cleanLatex(source);
    const intIdx = s.indexOf('\\int');
    if (intIdx === -1) return null;

    let cursor = intIdx + 4;
    const skipSpaces = () => {
      while (cursor < s.length && s[cursor] === ' ') cursor++;
    };

    let lowerBound = null;
    let upperBound = null;

    for (let k = 0; k < 2; k++) {
      skipSpaces();
      if (s[cursor] === '_' || s[cursor] === '^') {
        const kind = s[cursor++];
        skipSpaces();
        let val = '';
        if (s[cursor] === '{') {
          const grp = findBalancedGroup(s, cursor, '{', '}');
          if (!grp) return null;
          val = grp.content.trim();
          cursor = grp.endIdx;
        } else {
          const m = s.slice(cursor).match(/^(?:[+-]?\s*\\[a-zA-Z]+|[+-]?[a-zA-Z0-9.]+)/);
          if (!m) return null;
          val = m[0];
          cursor += val.length;
        }
        if (kind === '_') lowerBound = val;
        else upperBound = val;
      }
    }

    let rest = s.slice(cursor).trim();
    const eqPos = rest.indexOf('=');
    if (eqPos !== -1) rest = rest.slice(0, eqPos).trim();
    rest = rest
      .replace(/\[\[☃[^\]]*\]\]/g, '')
      .replace(/\$/g, '')
      .replace(/[.,;:?!]+$/, '')
      .trim();

    let variable = null;
    let integrand = null;

    const endDiffMatch = rest.match(/^(.*?)[\s*]*d([a-zA-Z])(?:\s*[.,;:?!]*)?\s*$/);
    if (endDiffMatch) {
      integrand = endDiffMatch[1].trim();
      variable = endDiffMatch[2];
      if (!integrand || integrand === '+') integrand = '1';
      if (integrand === '-') integrand = '-1';
    } else {
      const fracDiffMatch = rest.match(/^([+-]?\s*)\\frac\s*\{([^}]*?)d([a-zA-Z])\s*\}\s*\{(.+)\}\s*$/);
      if (fracDiffMatch) {
        const sign = fracDiffMatch[1].trim();
        const numBeforeD = fracDiffMatch[2].trim() || '1';
        variable = fracDiffMatch[3];
        integrand = `${sign}\\frac{${numBeforeD}}{${fracDiffMatch[4].trim()}}`;
      }
    }

    if (!variable || !integrand) return null;
    return {
      integrand,
      variable,
      lowerBound,
      upperBound,
      isDefinite: lowerBound !== null && upperBound !== null
    };
  }

  // Puiseux / Laurent polynomial parser for exact symbolic antiderivatives
  function makeConstPoly(frac) { return frac.isZero() ? [] : [{ coeff: frac, exp: new Frac(0n, 1n) }]; }
  function makeVarPoly() { return [{ coeff: new Frac(1n, 1n), exp: new Frac(1n, 1n) }]; }

  function normalizePoly(terms) {
    const map = new Map();
    for (const t of terms) {
      if (t.coeff.isZero()) continue;
      const k = t.exp.key();
      map.set(k, map.has(k) ? { coeff: map.get(k).coeff.add(t.coeff), exp: t.exp } : t);
    }
    return Array.from(map.values())
      .filter((x) => !x.coeff.isZero())
      .sort((a, b) => (a.exp.sub(b.exp).isZero() ? 0 : a.exp.sub(b.exp).isNegative() ? 1 : -1));
  }

  function addPoly(a, b) { return normalizePoly([...a, ...b]); }
  function negPoly(a) { return a.map((t) => ({ coeff: t.coeff.neg(), exp: t.exp })); }
  function subPoly(a, b) { return addPoly(a, negPoly(b)); }
  function mulPoly(a, b) {
    const out = [];
    for (const ta of a) for (const tb of b) out.push({ coeff: ta.coeff.mul(tb.coeff), exp: ta.exp.add(tb.exp) });
    return normalizePoly(out);
  }
  function divPoly(a, b) {
    const nb = normalizePoly(b);
    if (nb.length !== 1) throw new Error('Non-monomial denominator');
    return normalizePoly(a.map((ta) => ({ coeff: ta.coeff.div(nb[0].coeff), exp: ta.exp.sub(nb[0].exp) })));
  }

  function powPoly(base, expPoly) {
    const ne = normalizePoly(expPoly);
    if (ne.length === 0) return makeConstPoly(new Frac(1n, 1n));
    if (ne.length !== 1 || !ne[0].exp.isZero()) throw new Error('Variable exponent');
    const power = ne[0].coeff;
    const nb = normalizePoly(base);
    if (nb.length === 0) return [];
    if (nb.length === 1) {
      const term = nb[0];
      const newExp = term.exp.mul(power);
      if (power.isInteger()) {
        const p = power.n;
        return p >= 0n
          ? [{ coeff: new Frac(term.coeff.n ** p, term.coeff.d ** p), exp: newExp }]
          : [{ coeff: new Frac(term.coeff.d ** -p, term.coeff.n ** -p), exp: newExp }];
      }
      if (term.coeff.equals(new Frac(1n, 1n))) return [{ coeff: new Frac(1n, 1n), exp: newExp }];
      const q = Number(power.d);
      const p = power.n;
      if (term.coeff.n > 0n && q <= 6) {
        const rn = Math.round(Math.pow(Number(term.coeff.n), 1 / q));
        const rd = Math.round(Math.pow(Number(term.coeff.d), 1 / q));
        if (BigInt(rn) ** BigInt(q) === term.coeff.n && BigInt(rd) ** BigInt(q) === term.coeff.d) {
          const rf = new Frac(BigInt(rn), BigInt(rd));
          return p >= 0n
            ? [{ coeff: new Frac(rf.n ** p, rf.d ** p), exp: newExp }]
            : [{ coeff: new Frac(rf.d ** -p, rf.n ** -p), exp: newExp }];
        }
      }
      throw new Error('Irrational root');
    }
    if (power.isInteger() && power.n >= 0n && power.n <= 8n) {
      let acc = makeConstPoly(new Frac(1n, 1n));
      for (let k = 0n; k < power.n; k++) acc = mulPoly(acc, nb);
      return acc;
    }
    throw new Error('Unsupported poly power');
  }

  function parseToPoly(exprStr, variable) {
    const s = cleanLatex(exprStr);
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === ' ') { i++; continue; }
      if ('+-*/^'.includes(ch)) { tokens.push({ type: 'OP', value: ch }); i++; continue; }
      if ('({['.includes(ch)) { tokens.push({ type: 'LPAREN', value: ch }); i++; continue; }
      if (')}]'.includes(ch)) { tokens.push({ type: 'RPAREN', value: ch }); i++; continue; }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(s[i + 1] || ''))) {
        let numStr = '';
        while (i < s.length && (/\d/.test(s[i]) || s[i] === '.')) numStr += s[i++];
        tokens.push({ type: 'NUM', value: numStr });
        continue;
      }
      if (ch === '\\') {
        let cmd = '\\';
        i++;
        while (i < s.length && /[a-zA-Z]/.test(s[i])) cmd += s[i++];
        if (cmd === '\\frac') { tokens.push({ type: 'FRAC' }); continue; }
        if (cmd === '\\sqrt') { tokens.push({ type: 'SQRT' }); continue; }
        throw new Error(`Unsupported cmd ${cmd}`);
      }
      if (/[a-zA-Z]/.test(ch)) {
        if (ch === variable) { tokens.push({ type: 'VAR', value: ch }); i++; continue; }
        throw new Error(`Unexpected symbol ${ch}`);
      }
      throw new Error(`Unexpected char ${ch}`);
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];
    const canMul = (t) => t && ['VAR', 'NUM', 'FRAC', 'SQRT', 'LPAREN'].includes(t.type);

    function parseE() {
      let l = parseT();
      while (peek() && peek().type === 'OP' && '+-'.includes(peek().value)) {
        const op = consume().value;
        l = op === '+' ? addPoly(l, parseT()) : subPoly(l, parseT());
      }
      return l;
    }
    function parseT() {
      let l = parseU();
      while (peek()) {
        if (peek().type === 'OP' && '*/'.includes(peek().value)) {
          const op = consume().value;
          l = op === '*' ? mulPoly(l, parseU()) : divPoly(l, parseU());
        } else if (canMul(peek())) {
          l = mulPoly(l, parseU());
        } else break;
      }
      return l;
    }
    function parseU() {
      if (peek() && peek().type === 'OP' && '+-'.includes(peek().value)) {
        return consume().value === '-' ? negPoly(parseU()) : parseU();
      }
      return parseP();
    }
    function parseP() {
      let b = parseA();
      if (peek() && peek().type === 'OP' && peek().value === '^') {
        consume();
        b = powPoly(b, parseU());
      }
      return b;
    }
    function parseGroup() {
      if (peek() && peek().type === 'LPAREN') {
        consume();
        const inner = parseE();
        if (!consume()) throw new Error('Unclosed group');
        return inner;
      }
      return parseU();
    }
    function parseA() {
      const t = peek();
      if (!t) throw new Error('EOF');
      if (t.type === 'NUM') { consume(); return makeConstPoly(Frac.fromNumberString(t.value)); }
      if (t.type === 'VAR') { consume(); return makeVarPoly(); }
      if (t.type === 'LPAREN') return parseGroup();
      if (t.type === 'FRAC') { consume(); return divPoly(parseGroup(), parseGroup()); }
      if (t.type === 'SQRT') {
        consume();
        let deg = makeConstPoly(new Frac(2n, 1n));
        if (peek() && peek().type === 'LPAREN' && peek().value === '[') {
          consume();
          deg = parseE();
          consume();
        }
        return powPoly(parseGroup(), divPoly(makeConstPoly(new Frac(1n, 1n)), deg));
      }
      throw new Error('Bad token');
    }

    const res = parseE();
    if (pos < tokens.length) throw new Error('Trailing');
    return normalizePoly(res);
  }

  function evalPoly(poly, v) {
    return poly.reduce((s, t) => {
      if (v < 0 && t.exp.d % 2n === 1n) {
        const root = -Math.pow(-v, 1 / Number(t.exp.d));
        return s + t.coeff.toNumber() * Math.pow(root, Number(t.exp.n));
      }
      return s + t.coeff.toNumber() * Math.pow(v, t.exp.toNumber());
    }, 0);
  }

  function integratePoly(poly) {
    const out = [];
    for (const term of poly) {
      if (term.exp.equals(new Frac(-1n, 1n))) throw new Error('Exp -1');
      const newExp = term.exp.add(new Frac(1n, 1n));
      out.push({ coeff: term.coeff.div(newExp), exp: newExp });
    }
    return normalizePoly(out);
  }

  function formatAntiderivative(poly, variable, appendPlusC = false) {
    if (poly.length === 0) {
      const l = appendPlusC ? 'C' : '0';
      return { latex: l, display: l, keystrokes: [l] };
    }
    let latex = '';
    const keystrokes = [];

    poly.forEach((term, idx) => {
      const isNeg = term.coeff.isNegative();
      const absCoeff = term.coeff.abs();
      const a = absCoeff.n;
      const b = absCoeff.d;

      if (idx === 0) {
        if (isNeg) { latex += '-'; keystrokes.push('-'); }
      } else {
        latex += isNeg ? '-' : '+';
        keystrokes.push(isNeg ? '-' : '+');
      }

      if (term.exp.isZero()) {
        if (b === 1n) {
          latex += a.toString();
          pushChars(keystrokes, a.toString());
        } else {
          latex += `\\frac{${a}}{${b}}`;
          pushChars(keystrokes, a.toString());
          keystrokes.push('/');
          pushChars(keystrokes, b.toString());
          keystrokes.push('ArrowRight');
        }
        return;
      }

      if (!term.exp.isNegative()) {
        if (b === 1n) {
          if (a !== 1n) { latex += a.toString(); pushChars(keystrokes, a.toString()); }
        } else {
          latex += `\\frac{${a}}{${b}}`;
          pushChars(keystrokes, a.toString());
          keystrokes.push('/');
          pushChars(keystrokes, b.toString());
          keystrokes.push('ArrowRight');
        }
        latex += variable;
        keystrokes.push(variable);
        if (!term.exp.equals(new Frac(1n, 1n))) {
          if (term.exp.isInteger()) {
            const es = term.exp.n.toString();
            latex += `^{${es}}`;
            keystrokes.push('^');
            pushChars(keystrokes, es);
            keystrokes.push('ArrowRight');
          } else {
            const ps = term.exp.n.toString();
            const qs = term.exp.d.toString();
            latex += `^{\\frac{${ps}}{${qs}}}`;
            // Parenthesize fraction inside MathQuill exponent so '/' NEVER breaks out of superscript!
            keystrokes.push('^', '(');
            pushChars(keystrokes, ps);
            keystrokes.push('/');
            pushChars(keystrokes, qs);
            keystrokes.push('ArrowRight', ')', 'ArrowRight');
          }
        }
        return;
      }

      const posExp = term.exp.abs();
      const bPref = b === 1n ? '' : b.toString();
      let vDen = variable;
      if (!posExp.equals(new Frac(1n, 1n))) {
        vDen += posExp.isInteger() ? `^{${posExp.n}}` : `^{\\frac{${posExp.n}}{${posExp.d}}}`;
      }
      latex += `\\frac{${a}}{${bPref}${vDen}}`;

      pushChars(keystrokes, a.toString());
      keystrokes.push('/');
      if (b !== 1n) pushChars(keystrokes, b.toString());
      keystrokes.push(variable);
      if (!posExp.equals(new Frac(1n, 1n))) {
        if (posExp.isInteger()) {
          keystrokes.push('^');
          pushChars(keystrokes, posExp.n.toString());
          keystrokes.push('ArrowRight');
        } else {
          keystrokes.push('^', '(');
          pushChars(keystrokes, posExp.n.toString());
          keystrokes.push('/');
          pushChars(keystrokes, posExp.d.toString());
          keystrokes.push('ArrowRight', ')', 'ArrowRight');
        }
      }
      keystrokes.push('ArrowRight');
    });

    if (appendPlusC) { latex += '+C'; keystrokes.push('+', 'C'); }
    return { latex, display: latex, keystrokes };
  }

  function splitTopLevelAdditive(exprStr) {
    let s = cleanLatex(exprStr);
    while (s.startsWith('(') && s.endsWith(')')) {
      const grp = findBalancedGroup(s, 0, '(', ')');
      if (grp && grp.endIdx === s.length) s = grp.content.trim();
      else break;
    }
    const parts = [];
    let depth = 0;
    let cur = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ('({['.includes(ch)) depth++;
      else if (')}]'.includes(ch)) depth = Math.max(0, depth - 1);
      if (depth === 0 && i > 0 && (ch === '+' || ch === '-') && s[i - 1] !== '^' && s[i - 1] !== '*' && s[i - 1] !== '/') {
        if (cur.trim()) parts.push(cur.trim());
        cur = ch;
      } else cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }

  /**
   * Distributes top-level fractions \frac{A + B - C}{D} -> \frac{A}{D} + \frac{B}{D} - \frac{C}{D}
   * so integrands like \frac{2 + 5x e^x}{x}, \frac{e^{2x} - 3}{e^x}, \frac{\sin x + 2\cos x}{3} split cleanly!
   */
  function expandAdditiveIntegrandParts(exprStr) {
    const initial = splitTopLevelAdditive(exprStr);
    const expanded = [];
    for (const rawPart of initial) {
      let s = rawPart.trim();
      let outerSign = 1;
      if (s.startsWith('+')) s = s.slice(1).trim();
      else if (s.startsWith('-')) { outerSign = -1; s = s.slice(1).trim(); }

      if (s.startsWith('\\frac')) {
        let cur = 5;
        while (s[cur] === ' ') cur++;
        const gNum = findBalancedGroup(s, cur, '{', '}');
        if (gNum) {
          cur = gNum.endIdx;
          while (s[cur] === ' ') cur++;
          const gDen = findBalancedGroup(s, cur, '{', '}');
          if (gDen && s.slice(gDen.endIdx).trim() === '') {
            const numParts = splitTopLevelAdditive(gNum.content);
            if (numParts.length > 1) {
              for (const np of numParts) {
                let sub = np.trim();
                let subSign = outerSign;
                if (sub.startsWith('+')) sub = sub.slice(1).trim();
                else if (sub.startsWith('-')) { subSign = -subSign; sub = sub.slice(1).trim(); }
                expanded.push(`${subSign < 0 ? '-' : '+'}\\frac{${sub}}{${gDen.content}}`);
              }
              continue;
            }
          }
        }
      }
      expanded.push(rawPart);
    }
    return expanded;
  }

  function formatCoeffPrefix(absFrac, isFirst, isNeg) {
    let latex = '';
    const keys = [];
    if (isFirst) { if (isNeg) { latex += '-'; keys.push('-'); } }
    else { latex += isNeg ? '-' : '+'; keys.push(isNeg ? '-' : '+'); }
    if (absFrac.d === 1n) {
      if (absFrac.n !== 1n) { latex += absFrac.n.toString(); pushChars(keys, absFrac.n.toString()); }
    } else {
      latex += `\\frac{${absFrac.n}}{${absFrac.d}}`;
      pushChars(keys, absFrac.n.toString());
      keys.push('/');
      pushChars(keys, absFrac.d.toString());
      keys.push('ArrowRight');
    }
    return { latex, keys };
  }

  function parseCoeffString(rawCoeff) {
    const c = (rawCoeff || '').replace(/\*/g, '').trim();
    if (!c || c === '+') return new Frac(1n, 1n);
    if (c === '-') return new Frac(-1n, 1n);
    const poly = parseToPoly(c, '__const__');
    if (poly.length === 0) return new Frac(0n, 1n);
    if (poly.length === 1 && poly[0].exp.isZero()) return poly[0].coeff;
    throw new Error('Non-const');
  }

  /**
   * Parses linear coefficient k in expressions like "x", "-x", "3x", "\frac{1}{2}x", "\frac{x}{3}".
   */
  function parseLinearRateInVar(argStr, v) {
    const poly = parseToPoly(argStr, v);
    if (poly.length === 1 && poly[0].exp.equals(new Frac(1n, 1n))) {
      return poly[0].coeff;
    }
    throw new Error('Not linear in variable');
  }

  function formatLinearVarArg(kFrac, v) {
    if (kFrac.equals(new Frac(1n, 1n))) return { latex: v, keys: [v] };
    if (kFrac.equals(new Frac(-1n, 1n))) return { latex: `-${v}`, keys: ['-', v] };
    const keys = [...fracToKeystrokes(kFrac), v];
    return { latex: `${kFrac.toLatex()}${v}`, keys };
  }

  /**
   * Normalizes fractional transcendental terms such as:
   *  - \frac{\sin x}{3} -> \frac{1}{3}\sin x
   *  - \frac{2}{e^x} -> 2e^{-x}, \frac{3}{2e^{4x}} -> \frac{3}{2}e^{-4x}
   *  - \frac{5x e^x}{x} -> 5e^x, \frac{3x^2 \cos x}{2x^2} -> \frac{3}{2}\cos x
   */
  function normalizeFractionalTranscendentalPart(rawPart, v) {
    let s = cleanLatex(rawPart);
    let sign = 1;
    if (s.startsWith('+')) s = s.slice(1).trim();
    else if (s.startsWith('-')) { sign = -1; s = s.slice(1).trim(); }
    if (!s.startsWith('\\frac')) return rawPart;

    let cur = 5;
    while (s[cur] === ' ') cur++;
    const gNum = findBalancedGroup(s, cur, '{', '}');
    if (!gNum) return rawPart;
    cur = gNum.endIdx;
    while (s[cur] === ' ') cur++;
    const gDen = findBalancedGroup(s, cur, '{', '}');
    if (!gDen || s.slice(gDen.endIdx).trim() !== '') return rawPart;

    const numStr = gNum.content.trim();
    const denStr = gDen.content.trim();
    const signPref = sign < 0 ? '-' : '+';

    // Case 1: Constant denominator \frac{A}{c} (e.g. \frac{\sin x}{3}, \frac{3e^x}{4})
    try {
      const denC = parseCoeffString(denStr);
      if (!denC.isZero()) {
        const inv = new Frac(1n, 1n).div(denC);
        const signedInv = sign < 0 ? inv.neg() : inv;
        return `${signedInv.toLatex()}*${numStr}`;
      }
    } catch (_) {}

    // Case 2: Exponential denominator \frac{A}{c * e^{kv}} (e.g. \frac{2}{e^x}, \frac{e^{3x}}{2e^x})
    const denExpMatch = denStr.match(/^(.*?)e\s*(?:\^\s*\{([^}]+)\}|\^\s*([+-]?[a-zA-Z0-9]+))\s*$/);
    if (denExpMatch) {
      try {
        const cDen = parseCoeffString(denExpMatch[1]);
        const kDen = parseLinearRateInVar(denExpMatch[2] || denExpMatch[3], v);
        // Check if numerator is cNum or cNum * e^{kNum * v}
        const numExpMatch = numStr.match(/^(.*?)e\s*(?:\^\s*\{([^}]+)\}|\^\s*([+-]?[a-zA-Z0-9]+))\s*$/);
        if (numExpMatch) {
          const cNum = parseCoeffString(numExpMatch[1]);
          const kNum = parseLinearRateInVar(numExpMatch[2] || numExpMatch[3], v);
          const ratio = cNum.div(cDen);
          const signedRatio = sign < 0 ? ratio.neg() : ratio;
          const netK = kNum.sub(kDen);
          if (netK.isZero()) return signedRatio.toLatex();
          return `${signedRatio.toLatex()}e^{${formatLinearVarArg(netK, v).latex}}`;
        } else {
          const cNum = parseCoeffString(numStr);
          const ratio = cNum.div(cDen);
          const signedRatio = sign < 0 ? ratio.neg() : ratio;
          const netK = kDen.neg();
          return `${signedRatio.toLatex()}e^{${formatLinearVarArg(netK, v).latex}}`;
        }
      } catch (_) {}
    }

    // Case 3: Monomial denominator \frac{c * v^m * trans}{d * v^m} (e.g. \frac{5x e^x}{x}, \frac{3x^2 \sin x}{2x^2})
    try {
      const denPoly = parseToPoly(denStr, v);
      if (denPoly.length === 1 && !denPoly[0].exp.isZero()) {
        const transSplit = numStr.match(/^(.*?)(\\(?:sin|cos)\b.*|e\s*\^.*)$/);
        if (transSplit) {
          const frontPoly = parseToPoly(transSplit[1].replace(/\*\s*$/, '').trim() || '1', v);
          if (frontPoly.length === 1 && frontPoly[0].exp.equals(denPoly[0].exp)) {
            const ratio = frontPoly[0].coeff.div(denPoly[0].coeff);
            const signedRatio = sign < 0 ? ratio.neg() : ratio;
            return `${signedRatio.toLatex()}*${transSplit[2].trim()}`;
          }
        }
      }
    } catch (_) {}

    // Case 4: \frac{c}{\cos^2(kx)} or \frac{c}{\sin^2(kx)}
    const trigSqDen = denStr.match(/^\\(cos|sin)\^\{?2\}?\s*(?:\(\s*([^)]+)\s*\)|\{\s*([^}]+)\s*\}|([a-zA-Z0-9+-]+))\s*$/);
    if (trigSqDen) {
      try {
        const cNum = parseCoeffString(numStr);
        const signedC = sign < 0 ? cNum.neg() : cNum;
        const fn = trigSqDen[1] === 'cos' ? 'sec2' : 'csc2';
        const arg = trigSqDen[2] || trigSqDen[3] || trigSqDen[4];
        return `${signPref}__${fn}__(${signedC.abs().toPlainFraction()},${arg})`;
      } catch (_) {}
    }

    return rawPart;
  }

  function solveIntegralLatex(rawLatex, options = {}) {
    const hasPlusCOutside = options.hasPlusCOutside !== false;
    const spec = extractIntegralSpec(rawLatex);
    if (!spec) return { ok: false, reason: 'Không thấy ký hiệu nguyên hàm' };

    // 1. Definite integral exact evaluator (splits at |...| corners & 0 + recovers rationals, \pi, \sqrt, e, \ln!)
    if (spec.isDefinite) {
      try {
        const aVal = evalConstantLatex(spec.lowerBound);
        const bVal = evalConstantLatex(spec.upperBound);
        const fn = compileGeneralMathFn(spec.integrand, [spec.variable]);
        const lo = Math.min(aVal, bVal);
        const hi = Math.max(aVal, bVal);
        const bps = extractAbsBreakpoints(spec.integrand, spec.variable, lo, hi);
        const val = piecewiseSmoothIntegrate((x) => fn({ [spec.variable]: x }), aVal, bVal, bps, 48);
        const ctx = `${spec.integrand} ${spec.lowerBound} ${spec.upperBound}`;
        const sym = numberToExactSymbolic(val, false, 3, ctx);
        if (sym) {
          return {
            ok: true,
            kind: 'definite',
            variable: spec.variable,
            integrand: spec.integrand,
            latex: sym.latex,
            plainNumeric: sym.plainNumeric,
            display: sym.latex,
            keystrokes: sym.keystrokes,
            numericValue: val,
            evaluate: () => val,
            steps: [
              `Xác định cận tích phân từ ${spec.lowerBound} đến ${spec.upperBound}`,
              `Tính tích phân xác định ∫ (${spec.integrand}) d${spec.variable} = ${sym.latex}`
            ]
          };
        }
      } catch (_) {}
      // NEVER fall through from a definite integral to an indefinite x-expression!
      return { ok: false, reason: 'Không tính được giá trị chính xác của tích phân xác định' };
    }

    // 2. Indefinite Puiseux / Laurent polynomial integral (supports products, quotients, radicals, AND x^{-1} -> \ln|x|!)
    try {
      const v = spec.variable;
      const integrandPoly = parseToPoly(spec.integrand, v);
      const powerTerms = integrandPoly.filter((t) => !t.exp.equals(new Frac(-1n, 1n)));
      const logTerm = integrandPoly.find((t) => t.exp.equals(new Frac(-1n, 1n)));

      if (!logTerm) {
        const antiderivPoly = integratePoly(powerTerms);
        const formatted = formatAntiderivative(antiderivPoly, v, !hasPlusCOutside);
        return {
          ok: true,
          kind: 'indefinite',
          variable: v,
          integrand: spec.integrand,
          latex: formatted.latex,
          display: formatted.display,
          keystrokes: formatted.keystrokes,
          evaluate: (val) => evalPoly(antiderivPoly, val),
          steps: [
            `Áp dụng quy tắc lũy thừa: ∫ ${v}ⁿ d${v} = ${v}ⁿ⁺¹/(n+1) + C`,
            `Nguyên hàm của ${spec.integrand} theo ${v} là: ${formatted.latex}${hasPlusCOutside ? ' + C' : ''}`
          ]
        };
      } else {
        const antiderivPoly = integratePoly(powerTerms);
        const pieces = [];
        if (antiderivPoly.length > 0) {
          const fmt = formatAntiderivative(antiderivPoly, v, false);
          pieces.push({ latex: fmt.latex, keys: fmt.keystrokes });
        }
        const pref = formatCoeffPrefix(logTerm.coeff.abs(), pieces.length === 0, logTerm.coeff.isNegative());
        pieces.push({
          latex: `${pref.latex}\\ln\\left|${v}\\right|`,
          keys: [...pref.keys, 'l', 'n', '|', v, 'ArrowRight']
        });
        let fullLatex = pieces.map((p) => p.latex).join('');
        const fullKeys = pieces.flatMap((p) => p.keys);
        if (!hasPlusCOutside) { fullLatex += '+C'; fullKeys.push('+', 'C'); }
        return {
          ok: true,
          kind: 'indefinite',
          variable: v,
          integrand: spec.integrand,
          latex: fullLatex,
          display: fullLatex,
          keystrokes: fullKeys,
          evaluate: (val) => evalPoly(antiderivPoly, val) + logTerm.coeff.toNumber() * Math.log(Math.abs(val)),
          steps: [
            `Rút gọn biểu thức thành tổng các lũy thừa và hạng tử 1/${v}`,
            `Nguyên hàm theo ${v} là: ${fullLatex}${hasPlusCOutside ? ' + C' : ''}`
          ]
        };
      }
    } catch (_) {}

    // 3. Extended linear combination: Puiseux powers, 1/x, sin(kx), cos(kx), sec^2/csc^2, e^{kx}, 1/e^{kx}, a^x, c/(ax+b)
    try {
      const v = spec.variable;
      const rawParts = expandAdditiveIntegrandParts(spec.integrand);
      const pieces = [];

      for (const origPart of rawParts) {
        const idx = pieces.length;
        const part = normalizeFractionalTranscendentalPart(origPart, v);

        // 3a. Puiseux power or 1/v
        try {
          const pTerm = parseToPoly(part, v);
          const nonLog = pTerm.filter((t) => !t.exp.equals(new Frac(-1n, 1n)));
          const logT = pTerm.find((t) => t.exp.equals(new Frac(-1n, 1n)));
          if (nonLog.length > 0) {
            const intPoly = integratePoly(nonLog);
            const fmt = formatAntiderivative(intPoly, v, false);
            let l = fmt.latex;
            let k = [...fmt.keystrokes];
            if (pieces.length > 0 && !l.startsWith('-') && !l.startsWith('+')) { l = '+' + l; k = ['+', ...k]; }
            pieces.push({ latex: l, keys: k, evalAntideriv: (x) => evalPoly(intPoly, x) });
          }
          if (logT) {
            const pref = formatCoeffPrefix(logT.coeff.abs(), pieces.length === 0, logT.coeff.isNegative());
            pieces.push({
              latex: `${pref.latex}\\ln\\left|${v}\\right|`,
              keys: [...pref.keys, 'l', 'n', '|', v, 'ArrowRight'],
              evalAntideriv: (x) => logT.coeff.toNumber() * Math.log(Math.abs(x))
            });
          }
          if (pTerm.length > 0) continue;
        } catch (_) {}

        // 3b. Trig: c * \sin(kx) or c * \cos(kx)
        const trigMatch = part.match(/^(.*?)\\(sin|cos)\s*(?:\(\s*([^)]+)\s*\)|\{\s*([^}]+)\s*\}|([+-]?[a-zA-Z0-9\\frac{}]+))\s*$/);
        if (trigMatch) {
          const cFrac = parseCoeffString(trigMatch[1]);
          const fn = trigMatch[2];
          const argRaw = (trigMatch[3] ?? trigMatch[4] ?? trigMatch[5] ?? '').trim();
          const kFrac = parseLinearRateInVar(argRaw, v);
          // Normalize negative angle: sin(-kx) = -sin(kx), cos(-kx) = cos(kx)
          const absK = kFrac.abs();
          const effC = kFrac.isNegative() && fn === 'sin' ? cFrac.neg() : cFrac;
          const outCoeff = fn === 'sin' ? effC.div(absK).neg() : effC.div(absK);
          const outFn = fn === 'sin' ? 'cos' : 'sin';
          const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
          const fmtArg = formatLinearVarArg(absK, v);
          const keys = [...pref.keys, ...outFn.split(''), '(', ...fmtArg.keys, ')'];
          pieces.push({
            latex: `${pref.latex}\\${outFn}\\left(${fmtArg.latex}\\right)`,
            keys,
            evalAntideriv: (x) =>
              outFn === 'cos'
                ? outCoeff.toNumber() * Math.cos(absK.toNumber() * x)
                : outCoeff.toNumber() * Math.sin(absK.toNumber() * x)
          });
          continue;
        }

        // 3c. Exponential: c * e^{kx}
        const expMatch = part.match(/^(.*?)e\s*(?:\^\s*\{([^}]+)\}|\^\s*([+-]?[a-zA-Z0-9]+))\s*$/);
        if (expMatch) {
          const cFrac = parseCoeffString(expMatch[1]);
          const expRaw = (expMatch[2] ?? expMatch[3] ?? '').trim();
          const kFrac = parseLinearRateInVar(expRaw, v);
          const outCoeff = cFrac.div(kFrac);
          const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
          const fmtArg = formatLinearVarArg(kFrac, v);
          const keys = [...pref.keys, 'e', '^', ...fmtArg.keys, 'ArrowRight'];
          pieces.push({
            latex: `${pref.latex}e^{${fmtArg.latex}}`,
            keys,
            evalAntideriv: (x) => outCoeff.toNumber() * Math.exp(kFrac.toNumber() * x)
          });
          continue;
        }

        // 3d. Sec^2 / Csc^2 (from \frac{c}{\cos^2(kx)}, \sec^2(kx))
        const secCscMatch =
          part.match(/^([+-]?)__(sec2|csc2)__\(([^,]+),(.+)\)$/) ||
          part.match(/^(.*?)\\(sec|csc)\^\{?2\}?\s*(?:\(\s*([^)]+)\s*\)|\{\s*([^}]+)\s*\}|([a-zA-Z0-9+-]+))\s*$/);
        if (secCscMatch) {
          let cFrac, isSec, argRaw;
          if (secCscMatch[2] === 'sec2' || secCscMatch[2] === 'csc2') {
            cFrac = parseCoeffString(secCscMatch[3]);
            if (secCscMatch[1] === '-') cFrac = cFrac.neg();
            isSec = secCscMatch[2] === 'sec2';
            argRaw = secCscMatch[4].trim();
          } else {
            cFrac = parseCoeffString(secCscMatch[1]);
            isSec = secCscMatch[2] === 'sec';
            argRaw = (secCscMatch[3] ?? secCscMatch[4] ?? secCscMatch[5] ?? '').trim();
          }
          const kFrac = parseLinearRateInVar(argRaw, v).abs();
          const outCoeff = isSec ? cFrac.div(kFrac) : cFrac.div(kFrac).neg();
          const outFn = isSec ? 'tan' : 'cot';
          const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
          const fmtArg = formatLinearVarArg(kFrac, v);
          pieces.push({
            latex: `${pref.latex}\\${outFn}\\left(${fmtArg.latex}\\right)`,
            keys: [...pref.keys, ...outFn.split(''), '(', ...fmtArg.keys, ')'],
            evalAntideriv: (x) =>
              isSec
                ? outCoeff.toNumber() * Math.tan(kFrac.toNumber() * x)
                : outCoeff.toNumber() / Math.tan(kFrac.toNumber() * x)
          });
          continue;
        }

        // 3e. General base exponential c * a^x (e.g. 2^x, 5 * 3^x)
        const baseExpMatch = part.match(/^(.*?)(\d+)\s*(?:\^\s*\{\s*([a-zA-Z])\s*\}|\^\s*([a-zA-Z]))\s*$/);
        if (baseExpMatch && (baseExpMatch[3] === v || baseExpMatch[4] === v)) {
          const cFrac = parseCoeffString(baseExpMatch[1]);
          const baseNum = BigInt(baseExpMatch[2]);
          if (baseNum > 1n) {
            const isNeg = cFrac.isNegative();
            const absC = cFrac.abs();
            const signStr = idx === 0 ? (isNeg ? '-' : '') : isNeg ? '-' : '+';
            const numPrefix = absC.n === 1n ? '' : `${absC.n}\\cdot `;
            const denPrefix = absC.d === 1n ? '' : absC.d.toString();
            const latex = `${signStr}\\frac{${numPrefix}${baseNum}^{${v}}}{${denPrefix}\\ln\\left(${baseNum}\\right)}`;
            const keys = [];
            if (signStr) keys.push(signStr);
            if (absC.n !== 1n) { pushChars(keys, absC.n.toString()); keys.push('*'); }
            pushChars(keys, baseNum.toString());
            keys.push('^', v, 'ArrowRight', '/');
            if (absC.d !== 1n) pushChars(keys, absC.d.toString());
            keys.push('l', 'n', '(');
            pushChars(keys, baseNum.toString());
            keys.push(')', 'ArrowRight');
            pieces.push({
              latex,
              keys,
              evalAntideriv: (x) => (cFrac.toNumber() * Math.pow(Number(baseNum), x)) / Math.log(Number(baseNum))
            });
            continue;
          }
        }

        // 3f. Linear denominator c / (a*x + b) -> (c/a) \ln|ax+b|
        if (origPart.includes('\\frac')) {
          let s0 = cleanLatex(origPart);
          let sg = 1;
          if (s0.startsWith('+')) s0 = s0.slice(1).trim();
          else if (s0.startsWith('-')) { sg = -1; s0 = s0.slice(1).trim(); }
          if (s0.startsWith('\\frac')) {
            let cur = 5;
            while (s0[cur] === ' ') cur++;
            const gN = findBalancedGroup(s0, cur, '{', '}');
            if (gN) {
              cur = gN.endIdx;
              while (s0[cur] === ' ') cur++;
              const gD = findBalancedGroup(s0, cur, '{', '}');
              if (gD && s0.slice(gD.endIdx).trim() === '') {
                const cNum = parseCoeffString(gN.content);
                const denPoly = parseToPoly(gD.content, v);
                const maxDeg = denPoly.reduce((m, t) => Math.max(m, t.exp.toNumber()), 0);
                const minDeg = denPoly.reduce((m, t) => Math.min(m, t.exp.toNumber()), 0);
                if (maxDeg === 1 && minDeg >= 0 && denPoly.every((t) => t.exp.isInteger())) {
                  const aTerm = denPoly.find((t) => t.exp.equals(new Frac(1n, 1n)));
                  if (aTerm) {
                    const signedC = sg < 0 ? cNum.neg() : cNum;
                    const outCoeff = signedC.div(aTerm.coeff);
                    const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
                    const linFmt = formatAntiderivative(denPoly, v, false);
                    pieces.push({
                      latex: `${pref.latex}\\ln\\left|${linFmt.latex}\\right|`,
                      keys: [...pref.keys, 'l', 'n', '|', ...linFmt.keystrokes, 'ArrowRight'],
                      evalAntideriv: (x) => outCoeff.toNumber() * Math.log(Math.abs(evalPoly(denPoly, x)))
                    });
                    continue;
                  }
                }
              }
            }
          }
        }

        throw new Error('Unsupported term');
      }

      if (pieces.length > 0) {
        let fullLatex = pieces.map((p) => p.latex).join('');
        const fullKeys = pieces.flatMap((p) => p.keys);
        if (!hasPlusCOutside) { fullLatex += '+C'; fullKeys.push('+', 'C'); }
        return {
          ok: true,
          kind: 'indefinite',
          variable: v,
          integrand: spec.integrand,
          latex: fullLatex,
          display: fullLatex,
          keystrokes: fullKeys,
          evaluate: (x) => pieces.reduce((s, p) => s + p.evalAntideriv(x), 0),
          steps: [
            `Tách và rút gọn từng hạng tử nguyên hàm cơ bản (lũy thừa, sin/cos, eˣ, 1/x)`,
            `Kết quả nguyên hàm: ${fullLatex}${hasPlusCOutside ? ' + C' : ''}`
          ]
        };
      }
    } catch (_) {}

    return { ok: false, reason: 'Ngoài dạng nguyên hàm cơ bản' };
  }

  // =========================================================================
  // 4. Choice Matching Helpers (Numeric, Symbolic Antiderivative, Multi-Integral)
  // =========================================================================
  function stripMarkdownMathDelimiters(str) {
    if (!str) return '';
    const mathMatches = Array.from(String(str).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    if (mathMatches.length === 1 && String(str).replace(/\$[^$]+\$/g, '').trim().length < 5) {
      return mathMatches[0].trim();
    }
    return String(str).replace(/\$/g, '').trim();
  }

  /**
   * Evaluates a single choice as a number — including choices containing 1 or more definite integrals
   * (with optional front factors like \frac{\pi}{8} or sums \int_a^b ... dx + \int_b^c ... dx, and optional customFns!).
   */
  function evalChoiceAsNumber(choiceText, customFns = {}) {
    try {
      let s = stripMarkdownMathDelimiters(choiceText);
      const eq = s.match(/^[a-zA-Z]\s*=\s*(.+)$/);
      if (eq) s = eq[1];
      return compileGeneralMathFn(s, [], customFns)({});
    } catch (_) {
      try {
        let s = cleanLatex(stripMarkdownMathDelimiters(choiceText));
        if (!s.includes('\\int')) return NaN;
        s = s.replace(/^[=:\s]+/, '').trim();

        let guard = 0;
        while (s.includes('\\int') && guard++ < 10) {
          const intPos = s.indexOf('\\int');
          let cur = intPos + 4;
          const skipSp = () => { while (cur < s.length && s[cur] === ' ') cur++; };
          let loStr = null, hiStr = null;
          for (let k = 0; k < 2; k++) {
            skipSp();
            if (s[cur] === '_' || s[cur] === '^') {
              const kind = s[cur++];
              skipSp();
              if (s[cur] === '{') {
                const grp = findBalancedGroup(s, cur, '{', '}');
                if (!grp) return NaN;
                if (kind === '_') loStr = grp.content.trim();
                else hiStr = grp.content.trim();
                cur = grp.endIdx;
              } else {
                const m = s.slice(cur).match(/^(?:[+-]?\s*\\[a-zA-Z]+|[+-]?[a-zA-Z0-9.]+)/);
                if (!m) return NaN;
                if (kind === '_') loStr = m[0];
                else hiStr = m[0];
                cur += m[0].length;
              }
            }
          }
          if (loStr === null || hiStr === null) return NaN;

          // Scan forward to matching differential d<var> at parenthesis depth 0
          let depth = 0;
          let diffEnd = -1;
          let diffStart = -1;
          let intVar = null;
          for (let j = cur; j < s.length; j++) {
            const ch = s[j];
            if ('({['.includes(ch)) depth++;
            else if (')}]'.includes(ch)) depth = Math.max(0, depth - 1);
            if (depth === 0 && ch === 'd' && /[a-zA-Z]/.test(s[j + 1] || '') && !/[a-zA-Z]/.test(s[j - 1] || '') && !/[a-zA-Z]/.test(s[j + 2] || '')) {
              diffStart = j;
              intVar = s[j + 1];
              diffEnd = j + 2;
              break;
            }
          }
          if (diffEnd === -1 || !intVar) return NaN;

          let integrand = s.slice(cur, diffStart).replace(/[\s*]+$/, '').trim();
          if (!integrand || integrand === '+') integrand = '1';
          if (integrand === '-') integrand = '-1';

          const aVal = compileGeneralMathFn(loStr, [], customFns)({});
          const bVal = compileGeneralMathFn(hiStr, [], customFns)({});
          const fn = compileGeneralMathFn(integrand, [intVar], customFns);
          const bps = extractAbsBreakpoints(integrand, intVar, Math.min(aVal, bVal), Math.max(aVal, bVal));
          const val = piecewiseSmoothIntegrate((v) => fn({ [intVar]: v }), aVal, bVal, bps, 40);
          if (!Number.isFinite(val)) return NaN;

          const safeValStr = Math.abs(val) < 1e-11 ? '0' : val.toFixed(12);
          s = `${s.slice(0, intPos)}(${safeValStr})${s.slice(diffEnd)}`;
        }

        return compileGeneralMathFn(s, [], customFns)({});
      } catch (_) {
        return NaN;
      }
    }
  }

  function doesChoiceMatchAntiderivative(choiceLatex, variable, targetEvalFn) {
    try {
      let cleaned = cleanLatex(stripMarkdownMathDelimiters(choiceLatex))
        .replace(/[+ -]*C\s*$/i, '')
        .replace(/^\s*=\s*/, '')
        .trim();
      if (!cleaned) return false;
      const fn = compileGeneralMathFn(cleaned, [variable]);
      const posPts = [1.31, 2.17, 2.89];
      const posDiffs = posPts.map((v) => fn({ [variable]: v }) - targetEvalFn(v));
      if (posDiffs.some((d) => !Number.isFinite(d))) return false;
      if (Math.max(...posDiffs) - Math.min(...posDiffs) >= 1e-4) return false;
      // Distinguish \ln|x| from \ln(x) by also checking negative points whenever targetEvalFn is finite there!
      const negPts = [-2.17, -1.31];
      if (negPts.every((v) => Number.isFinite(targetEvalFn(v)))) {
        const negVals = negPts.map((v) => fn({ [variable]: v }));
        if (negVals.some((val) => !Number.isFinite(val))) return false;
        const negDiffs = negPts.map((v, i) => negVals[i] - targetEvalFn(v));
        if (Math.max(...negDiffs) - Math.min(...negDiffs) >= 1e-4) return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function isNoneOfTheAboveChoice(ch) {
    if (!ch) return false;
    if (ch.isNoneOfTheAbove) return true;
    const raw = `${ch.content || ''} ${ch.latex || ''} ${ch.text || ''}`.toLowerCase();
    return /không có|không phải các đáp án|không phải đáp án|không đáp án nào|không phương án nào|không tồn tại|không đạt|tất cả đều sai|none of the above|no critical|no local|no absolute|no relative/.test(
      raw
    );
  }

  function normalizeLatexForChoiceCompare(raw) {
    return cleanLatex(stripMarkdownMathDelimiters(raw || ''))
      .replace(/\\left|\\right/g, '')
      .replace(/\{\s*([a-zA-Z0-9])\s*\}/g, '$1')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function matchPlanToRadioChoice(plan, choices) {
    if (!plan || !Array.isArray(choices) || choices.length === 0) return -1;

    // 1. Definite integral or explicit numeric answer -> ALWAYS match exact numeric value first!
    if (plan.kind === 'definite' && Number.isFinite(plan.numericValue)) {
      const nIdx = findChoiceIndexByNumber(choices, plan.numericValue, 1e-3);
      if (nIdx !== -1) return nIdx;
    }

    // 2. Indefinite antiderivative match (handles +C, \ln|x|, radicals, algebraic rewrites)
    if (plan.kind !== 'definite' && typeof plan.evaluate === 'function' && plan.variable) {
      const matchingIndices = [];
      choices.forEach((ch, idx) => {
        if (doesChoiceMatchAntiderivative(ch.content || ch.latex || ch.text || '', plan.variable, plan.evaluate)) {
          matchingIndices.push(idx);
        }
      });
      if (matchingIndices.length > 0) {
        const canonical = matchingIndices.find((idx) => {
          const raw = cleanLatex(stripMarkdownMathDelimiters(choices[idx].content || choices[idx].latex || ''));
          const unsimp = raw.match(
            new RegExp(`${plan.variable}\\s*\\\\sqrt\\s*\\[(\\d+)\\]\\s*\\{\\s*${plan.variable}\\s*\\^\\s*\\{?(\\d+)\\}?\\s*\\}`)
          );
          return !(unsimp && Number(unsimp[2]) >= Number(unsimp[1]));
        });
        return canonical !== undefined ? canonical : matchingIndices[0];
      }
    }

    // 3. Fallback numeric value match (for non-integral plans that return a numeric plainNumeric/latex)
    const targetNum = Number.isFinite(plan.numericValue)
      ? plan.numericValue
      : evalChoiceAsNumber(plan.plainNumeric || plan.latex || '');
    if (Number.isFinite(targetNum)) {
      const nIdx = findChoiceIndexByNumber(choices, targetNum, 1e-3);
      if (nIdx !== -1) return nIdx;
    }

    // 3. Normalized LaTeX string match (with or without trailing +C)
    const targetNorm = normalizeLatexForChoiceCompare(plan.latex || plan.plainNumeric || '');
    const targetNoC = targetNorm.replace(/\+c$/, '');
    if (targetNoC.length >= 2) {
      const strMatches = [];
      choices.forEach((ch, idx) => {
        const cn = normalizeLatexForChoiceCompare(ch.content || ch.latex || ch.text || '');
        const cnNoC = cn.replace(/\+c$/, '');
        if (cn && (cn === targetNorm || (cnNoC && cnNoC === targetNoC))) {
          strMatches.push(idx);
        }
      });
      if (strMatches.length === 1) return strMatches[0];
    }

    return -1;
  }

  function findChoiceIndexByNumber(choices, targetVal, tol = 1e-3, customFns = {}, preferredDiffVar = null) {
    if (!Array.isArray(choices) || !Number.isFinite(targetVal)) return -1;
    const matches = [];
    choices.forEach((ch, idx) => {
      const raw = ch.content || ch.latex || '';
      const cVal = evalChoiceAsNumber(raw, customFns);
      if (Number.isFinite(cVal)) {
        const err = Math.abs(cVal - targetVal);
        if (err <= tol) {
          const hasPreferredDiff = preferredDiffVar ? new RegExp(`d${preferredDiffVar}\\b`).test(cleanLatex(raw)) : false;
          matches.push({ idx, err, hasPreferredDiff });
        }
      }
    });
    if (matches.length === 0) return -1;
    matches.sort((a, b) => {
      if (a.hasPreferredDiff !== b.hasPreferredDiff && Math.abs(a.err - b.err) < 1e-5) {
        return a.hasPreferredDiff ? -1 : 1;
      }
      return a.err - b.err;
    });
    return matches[0].idx;
  }

  // =========================================================================
  // 5. Specialized Solvers for All 25 Toán 12 Exercises + Quizzes + Unit Tests
  // =========================================================================

  /**
   * Extract function definitions like f(x) = ..., g(x) = ..., y = ... from Perseus Markdown.
   */
  function extractFunctionDefs(markdown) {
    const defs = [];
    const mathBlocks = Array.from(String(markdown).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of mathBlocks) {
      const cleaned = cleanLatex(blk);
      const m = cleaned.match(/^([fghyFGHkK])\s*(?:\(\s*([a-zA-Z])\s*\))?\s*=\s*(.+)$/);
      if (m) {
        const name = m[1];
        const variable = m[2] || 'x';
        const expr = m[3].trim();
        if (!expr.includes('\\int') && expr !== '?') {
          try {
            const fn = compileGeneralMathFn(expr, [variable]);
            defs.push({ name, variable, expr, fn: (v) => fn({ [variable]: v }) });
          } catch (_) {}
        }
      }
    }
    return defs;
  }

  /**
   * Extract explicit derivative definitions like f'(x) = ..., g^{\prime}(x) = ..., y' = ...
   */
  function extractDerivativeDefs(markdown) {
    const defs = [];
    const mathBlocks = Array.from(String(markdown).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of mathBlocks) {
      const cleaned = cleanLatex(blk);
      const m = cleaned.match(
        /^([fghyFGH])\s*(?:\\prime|'|'\s*|\^\{\s*\\prime\s*\}|\^\\prime)\s*(?:\(\s*([a-zA-Z])\s*\))?\s*=\s*(.+)$/
      );
      if (m) {
        const name = m[1];
        const variable = m[2] || 'x';
        const expr = m[3].trim();
        try {
          const fn = compileGeneralMathFn(expr, [variable]);
          defs.push({ name, variable, expr, fn: (v) => fn({ [variable]: v }) });
        } catch (_) {}
      }
    }
    return defs;
  }

  /**
   * Find roots of h(x) = 0 on [lo, hi] via dense scan + bisection refinement.
   */
  function findRootsOnInterval(hFn, lo = -25, hi = 25, steps = 4000) {
    const roots = [];
    const dx = (hi - lo) / steps;
    let prevPrevX = lo;
    let prevPrevY = hFn(lo);
    let prevX = lo;
    let prevY = prevPrevY;

    if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-7) {
      roots.push(prevX);
    }

    for (let i = 1; i <= steps; i++) {
      const curX = lo + i * dx;
      const curY = hFn(curX);

      if (Number.isFinite(curY) && Math.abs(curY) < 1e-7) {
        roots.push(curX);
      } else if (!Number.isFinite(prevY) && Number.isFinite(curY)) {
        let bad = prevX, good = curX;
        for (let it = 0; it < 50; it++) {
          const mid = 0.5 * (bad + good);
          if (Number.isFinite(hFn(mid))) good = mid;
          else bad = mid;
        }
        if (Math.abs(hFn(good)) < 1e-4) roots.push(good);
      } else if (Number.isFinite(prevY) && !Number.isFinite(curY)) {
        let good = prevX, bad = curX;
        for (let it = 0; it < 50; it++) {
          const mid = 0.5 * (good + bad);
          if (Number.isFinite(hFn(mid))) good = mid;
          else bad = mid;
        }
        if (Math.abs(hFn(good)) < 1e-4) roots.push(good);
      } else if (Number.isFinite(prevY) && Number.isFinite(curY) && prevY * curY < 0) {
        // Guard against sign jump across vertical asymptote (pole)
        if (Math.abs(prevY) < 1e3 && Math.abs(curY) < 1e3 && Math.abs(curY - prevY) < 1e3) {
          let a = prevX, b = curX, fa = prevY;
          let pole = false;
          for (let it = 0; it < 55; it++) {
            const mid = 0.5 * (a + b);
            const fm = hFn(mid);
            if (!Number.isFinite(fm) || Math.abs(fm) > 1e5) { pole = true; break; }
            if (Math.abs(fm) < 1e-13) { a = b = mid; break; }
            if (fa * fm <= 0) b = mid;
            else { a = mid; fa = fm; }
          }
          const r = 0.5 * (a + b);
          if (!pole && Number.isFinite(hFn(r)) && Math.abs(hFn(r)) < 1e-5) roots.push(r);
        }
      } else if (
        i >= 2 &&
        Number.isFinite(prevPrevY) &&
        Number.isFinite(prevY) &&
        Number.isFinite(curY) &&
        Math.abs(prevY) < 0.05 &&
        Math.abs(prevY) <= Math.abs(prevPrevY) &&
        Math.abs(prevY) <= Math.abs(curY)
      ) {
        // Tangent / even-multiplicity root (e.g. cos(x) = -cos(x)+2 -> 2cos(x)-2 touches 0 without sign change!)
        let a = prevPrevX, b = curX;
        const phi = 0.6180339887498949;
        let c = b - phi * (b - a);
        let d = a + phi * (b - a);
        let fc = Math.abs(hFn(c));
        let fd = Math.abs(hFn(d));
        for (let it = 0; it < 48; it++) {
          if (fc < fd) {
            b = d; d = c; fd = fc;
            c = b - phi * (b - a);
            fc = Math.abs(hFn(c));
          } else {
            a = c; c = d; fc = fd;
            d = a + phi * (b - a);
            fd = Math.abs(hFn(d));
          }
        }
        const r = 0.5 * (a + b);
        if (Number.isFinite(hFn(r)) && Math.abs(hFn(r)) < 1e-6) roots.push(r);
      }

      prevPrevX = prevX;
      prevPrevY = prevY;
      prevX = curX;
      prevY = curY;
    }

    roots.sort((a, b) => a - b);
    const unique = [];
    for (const r of roots) {
      if (unique.length === 0 || Math.abs(r - unique[unique.length - 1]) > 1e-4) {
        unique.push(r);
      }
    }
    return unique;
  }

  /**
   * Snap floating point coordinate to nearby exact rational if within 1e-5 (e.g. 0.9999999 -> 1, 2.333333 -> 7/3).
   */
  function snapNearRational(x) {
    const f = floatToFrac(x, 120, 1e-5);
    return f ? f.toNumber() : x;
  }

  /**
   * Test whether xVal is an interior critical point of f (f'(x)=0, corner, cusp, or vertical tangent),
   * strictly excluding points outside domain or vertical asymptotes.
   */
  function isCriticalPointOfFn(f, xVal) {
    const fx = f(xVal);
    if (!Number.isFinite(fx) || Math.abs(fx) > 1e8) return false;
    // Must be defined on a small two-sided neighborhood and continuous at xVal
    const fMinus = f(xVal - 1e-6);
    const fPlus = f(xVal + 1e-6);
    if (!Number.isFinite(fMinus) || !Number.isFinite(fPlus)) return false;
    if (Math.abs(fPlus - fx) > 0.05 * (1 + Math.abs(fx)) || Math.abs(fx - fMinus) > 0.05 * (1 + Math.abs(fx))) {
      return false;
    }

    const d5 = (f(xVal + 1e-5) - f(xVal - 1e-5)) / 2e-5;
    const d6 = (fPlus - fMinus) / 2e-6;
    const d7 = (f(xVal + 1e-7) - f(xVal - 1e-7)) / 2e-7;
    const leftD = (fx - fMinus) / 1e-6;
    const rightD = (fPlus - fx) / 1e-6;

    const isZeroDeriv = Number.isFinite(d6) && Math.abs(d6) < 1e-3 && Math.abs(rightD - leftD) < 1e-2;
    const isCornerOrCusp = !Number.isFinite(d6) || Math.abs(rightD - leftD) > 1e-2;
    const isVerticalTangent =
      Number.isFinite(d7) &&
      Number.isFinite(d5) &&
      Math.abs(d7) > 150 &&
      Math.abs(d7) > 3.5 * Math.abs(d5);

    return isZeroDeriv || isCornerOrCusp || isVerticalTangent;
  }

  /**
   * Comprehensive critical point finder on (lo, hi): catches smooth zeros of f', corners |x-a|,
   * cusps (x-a)^{2/3}, AND odd vertical tangents (x-a)^{1/3}, while rejecting vertical asymptotes!
   */
  function findCriticalPointsOnInterval(f, lo = -20, hi = 20, steps = 4000) {
    const deriv = (x) => (f(x + 1e-6) - f(x - 1e-6)) / 2e-6;
    const raw = [];
    const dx = (hi - lo) / steps;

    let prevX = lo + 1e-7;
    let prevD = deriv(prevX);

    for (let i = 1; i <= steps; i++) {
      const curX = i === steps ? hi - 1e-7 : lo + i * dx;
      const curD = deriv(curX);

      if (Number.isFinite(curD) && Math.abs(curD) < 1e-4) {
        const s = snapNearRational(curX);
        if (s > lo + 1e-7 && s < hi - 1e-7 && isCriticalPointOfFn(f, s)) raw.push(s);
      } else if (Number.isFinite(prevD) && Number.isFinite(curD) && prevD * curD <= 0) {
        // Bisect sign change of derivative — works for smooth zeros, corners, AND cusps!
        let a = prevX, b = curX, da = prevD;
        for (let it = 0; it < 55; it++) {
          const mid = 0.5 * (a + b);
          const dm = deriv(mid);
          if (!Number.isFinite(dm)) break;
          if (Math.abs(dm) < 1e-12) { a = b = mid; break; }
          if (da * dm <= 0) b = mid;
          else { a = mid; da = dm; }
        }
        const cand = snapNearRational(0.5 * (a + b));
        if (cand > lo + 1e-7 && cand < hi - 1e-7 && isCriticalPointOfFn(f, cand)) {
          raw.push(cand);
        }
      } else if (Number.isFinite(curD) && Math.abs(curD) > 40) {
        // Check nearby snapped rational for odd vertical tangent (e.g. x^{1/3} at x=0)
        const cand = snapNearRational(curX);
        if (cand > lo + 1e-7 && cand < hi - 1e-7 && isCriticalPointOfFn(f, cand)) {
          raw.push(cand);
        }
      }

      prevX = curX;
      prevD = curD;
    }

    // Also test integer & half-integer points in (lo, hi) directly for exact corners/cusps/tangents
    for (let k = Math.ceil(lo * 2); k <= Math.floor(hi * 2); k++) {
      const x = k / 2;
      if (x > lo + 1e-7 && x < hi - 1e-7 && isCriticalPointOfFn(f, x)) {
        raw.push(x);
      }
    }

    raw.sort((a, b) => a - b);
    const unique = [];
    for (const r of raw) {
      if (unique.length === 0 || Math.abs(r - unique[unique.length - 1]) > 1e-3) {
        unique.push(r);
      }
    }
    return unique;
  }

  /**
   * Scan natural domain transitions (finite <-> NaN/Infinity) to find exact finite domain endpoints
   * (like x = ±2 for \sqrt{4 - x^2}) and detect interior vertical asymptotes (like 1/(x-1)).
   */
  function analyzeDomainBoundaries(f, lo = -40, hi = 40, steps = 5000) {
    const endpoints = [];
    let unboundedAbove = false;
    let unboundedBelow = false;
    const dx = (hi - lo) / steps;

    let prevX = lo;
    let prevY = f(prevX);

    for (let i = 1; i <= steps; i++) {
      const curX = lo + i * dx;
      const curY = f(curX);
      const prevFin = Number.isFinite(prevY) && Math.abs(prevY) < 1e9;
      const curFin = Number.isFinite(curY) && Math.abs(curY) < 1e9;

      if (prevFin !== curFin) {
        let good = prevFin ? prevX : curX;
        let bad = prevFin ? curX : prevX;
        let yMidStage = f(good);
        for (let it = 0; it < 55; it++) {
          const mid = 0.5 * (good + bad);
          const ym = f(mid);
          if (Number.isFinite(ym) && Math.abs(ym) < 1e9) {
            good = mid;
            if (it === 25) yMidStage = ym;
          } else {
            bad = mid;
          }
        }
        const yNear = f(good);
        if (Math.abs(yNear) > 50 && Math.abs(yNear) > 2.5 * Math.abs(yMidStage)) {
          if (yNear > 0) unboundedAbove = true;
          if (yNear < 0) unboundedBelow = true;
        } else {
          const snapped = snapNearRational(good);
          const ySnap = f(snapped);
          endpoints.push(Number.isFinite(ySnap) ? snapped : good);
        }
      } else if (prevFin && curFin && prevY * curY < 0 && Math.abs(curY - prevY) > 200) {
        // Pole jumping across grid cell without hitting exact pole
        unboundedAbove = true;
        unboundedBelow = true;
      }

      prevX = curX;
      prevY = curY;
    }

    return { endpoints, unboundedAbove, unboundedBelow };
  }

  /**
   * Parse interval choice like "(-1; 1)", "(-\infty; -2)", "(1; +\infty)", "[-2; 3]".
   */
  function parseIntervalChoice(choiceStr) {
    const s = cleanLatex(stripMarkdownMathDelimiters(choiceStr));
    const m = s.match(/^[([[]\s*([^;,]+)\s*[;,]\s*([^)\]]+)\s*[)\]]$/);
    if (!m) return null;
    try {
      const lo = evalConstantLatex(m[1].trim());
      const hi = evalConstantLatex(m[2].trim());
      if (Number.isNaN(lo) || Number.isNaN(hi) || !(hi > lo)) return null;
      return { lo, hi };
    } catch (_) {
      return null;
    }
  }

  /**
   * CH1 Solver: Critical points, Local extrema, Global extrema on [a,b] or R, Continuity, & Monotonicity.
   */
  function findChoiceIndexByCount(choices, count) {
    if (!Array.isArray(choices) || choices.length === 0) return -1;
    const numIdx = findChoiceIndexByNumber(choices, count, 1e-3);
    if (numIdx !== -1) return numIdx;
    const viWords = {
      0: ['không', '0', 'không có'],
      1: ['một', '1'],
      2: ['hai', '2'],
      3: ['ba', '3'],
      4: ['bốn', '4'],
      5: ['năm', '5'],
      6: ['sáu', '6']
    };
    const targets = viWords[count] || [String(count)];
    return choices.findIndex((ch) => {
      const txt = stripMarkdownMathDelimiters(ch.content || ch.latex || ch.text || '')
        .toLowerCase()
        .replace(/[.*?!,;()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return targets.includes(txt);
    });
  }

  function solveChapter1Extrema(rawContent, choices, multipleSelect, slug, widgetType) {
    if (!rawContent) return null;
    const lowerTxt = rawContent.toLowerCase().replace(/\*/g, '').replace(/[\u2018\u2019\u2032]/g, "'");

    // Parse closed interval [a; b] or [a, b], two-sided a <= x <= b / a < x < b, OR one-sided x < c, x > c
    let domLo = -20;
    let domHi = 20;
    let hasClosedInterval = false;
    let hasOpenInterval = false;
    let hasOneSidedBound = false;

    const bracketDom = rawContent.match(/\[\s*([^;\],$]+)\s*[;,]\s*([^\]$]+)\s*\]/);
    if (bracketDom) {
      try {
        domLo = evalConstantLatex(bracketDom[1]);
        domHi = evalConstantLatex(bracketDom[2]);
        hasClosedInterval = Number.isFinite(domLo) && Number.isFinite(domHi);
      } catch (_) {}
    } else {
      const cleanedRaw = cleanLatex(rawContent).replace(/\$/g, ' ');
      const boundAtom = '(?:[+-]?\\s*(?:\\\\frac\\{[^}]+\\}\\{[^}]+\\}|\\d+(?:\\.\\d+)?\\s*\\\\pi|\\\\pi|\\d+(?:\\.\\d+)?))';
      const closedIneq = cleanedRaw.match(
        new RegExp(`(${boundAtom})\\s*(?:\\\\leq|\\\\le|<=|≤)\\s*[a-zA-Z]\\s*(?:\\\\leq|\\\\le|<=|≤)\\s*(${boundAtom})`)
      );
      if (closedIneq) {
        try {
          domLo = evalConstantLatex(closedIneq[1]);
          domHi = evalConstantLatex(closedIneq[2]);
          hasClosedInterval = Number.isFinite(domLo) && Number.isFinite(domHi);
        } catch (_) {}
      } else {
        const openIneq = cleanedRaw.match(
          new RegExp(`(${boundAtom})\\s*<\\s*[a-zA-Z]\\s*<\\s*(${boundAtom})`)
        );
        if (openIneq) {
          try {
            domLo = evalConstantLatex(openIneq[1]);
            domHi = evalConstantLatex(openIneq[2]);
            hasOpenInterval = Number.isFinite(domLo) && Number.isFinite(domHi);
          } catch (_) {}
        } else {
          // One-sided domain restriction: "với $x < 3$", "với $x > 0$", "với $x \le 5$", "với $x \ge 1$"
          const ltM = cleanedRaw.match(/(?:với|cho|trên)\s+[a-zA-Z]\s*(?:<|\\le[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/i);
          const gtM = cleanedRaw.match(/(?:với|cho|trên)\s+[a-zA-Z]\s*(?:>|\\ge[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/i);
          if (ltM) {
            try {
              const v = evalConstantLatex(ltM[1]);
              if (Number.isFinite(v)) { domHi = v; hasOneSidedBound = true; }
            } catch (_) {}
          }
          if (gtM) {
            try {
              const v = evalConstantLatex(gtM[1]);
              if (Number.isFinite(v)) { domLo = v; hasOneSidedBound = true; }
            } catch (_) {}
          }
        }
      }
    }

    // 0. EVT Continuity Conceptual Question ("Hàm số nào dưới đây chắc chắn có GTLN và GTNN trên đoạn [a; b]?" / "liên tục trên đoạn")
    const defs = extractFunctionDefs(rawContent);
    const derivDefs = extractDerivativeDefs(rawContent);

    if (
      defs.length === 0 &&
      derivDefs.length === 0 &&
      hasClosedInterval &&
      Array.isArray(choices) &&
      choices.length > 0 &&
      ((lowerTxt.includes('giá trị lớn nhất') && lowerTxt.includes('giá trị nhỏ nhất')) || lowerTxt.includes('liên tục'))
    ) {
      const contIndices = [];
      choices.forEach((ch, idx) => {
        const raw = stripMarkdownMathDelimiters(ch.content || ch.latex || '');
        const cleaned = cleanLatex(raw);
        const eq = cleaned.match(/^(?:[a-zA-Z]\s*\(\s*([a-zA-Z])\s*\)|y)\s*=\s*(.+)$/);
        const vName = eq ? eq[1] || 'x' : 'x';
        const expr = eq ? eq[2].trim() : cleaned;
        try {
          const fn = compileGeneralMathFn(expr, [vName]);
          const evalAt = (x) => fn({ [vName]: x });
          let ok = true;
          const N = 2400;
          let prevY = evalAt(domLo);
          if (!Number.isFinite(prevY) || Math.abs(prevY) > 1e6) ok = false;
          for (let k = 1; k <= N && ok; k++) {
            const x = domLo + ((domHi - domLo) * k) / N;
            const y = evalAt(x);
            if (!Number.isFinite(y) || Math.abs(y) > 1e6) { ok = false; break; }
            if (Math.abs(y - prevY) > 50 * (1 + Math.min(Math.abs(y), Math.abs(prevY)))) { ok = false; break; }
            prevY = y;
          }
          // Also check exact rational points p/q with q <= 12 inside [domLo, domHi]
          for (let q = 1; q <= 12 && ok; q++) {
            for (let p = Math.ceil(domLo * q); p <= Math.floor(domHi * q); p++) {
              const y = evalAt(p / q);
              if (!Number.isFinite(y) || Math.abs(y) > 1e6) { ok = false; break; }
            }
          }
          if (ok) contIndices.push(idx);
        } catch (_) {}
      });

      if (contIndices.length > 0) {
        return {
          ok: true,
          action: multipleSelect ? 'multi_radio' : 'radio',
          choiceIndices: contIndices,
          choiceIndex: contIndices[0],
          steps: [
            `Theo Định lý GTLN - GTNN (Weierstrass), hàm số liên tục trên đoạn [${domLo}; ${domHi}] chắc chắn đạt GTLN và GTNN`,
            `Kiểm tra tính xác định và liên tục trên [${domLo}; ${domHi}] → Chọn đáp án ${contIndices.map((i) => String.fromCharCode(65 + i)).join(', ')}`
          ]
        };
      }
    }

    // 0b. Questions giving explicit derivative f'(x) = ... (Monotonicity, Extrema count, Local extrema locations)
    if (derivDefs.length > 0 && defs.length === 0) {
      const dDef = derivDefs[0];
      const df = dDef.fn;

      // Monotonicity from f'(x)
      if ((lowerTxt.includes('đồng biến') || lowerTxt.includes('nghịch biến')) && Array.isArray(choices) && choices.length > 0) {
        const wantInc = lowerTxt.includes('đồng biến') && !lowerTxt.includes('nghịch biến');
        const valid = [];
        choices.forEach((ch, idx) => {
          const iv = parseIntervalChoice(ch.content || ch.latex || '');
          if (!iv) return;
          const a = Math.max(iv.lo, -35);
          const b = Math.min(iv.hi, 35);
          if (!(b > a)) return;
          let allNonWrong = true;
          let strictCount = 0;
          const M = 60;
          for (let k = 1; k < M; k++) {
            const x = a + ((b - a) * k) / M;
            const val = df(x);
            if (!Number.isFinite(val)) { allNonWrong = false; break; }
            if (wantInc) {
              if (val < -1e-9) { allNonWrong = false; break; }
              if (val > 1e-7) strictCount++;
            } else {
              if (val > 1e-9) { allNonWrong = false; break; }
              if (val < -1e-7) strictCount++;
            }
          }
          if (allNonWrong && strictCount >= Math.floor(M * 0.8)) {
            valid.push({ idx, span: (Number.isFinite(iv.hi) ? iv.hi : 1000) - (Number.isFinite(iv.lo) ? iv.lo : -1000) });
          }
        });
        if (valid.length > 0) {
          valid.sort((a, b) => b.span - a.span);
          const indices = valid.map((v) => v.idx);
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndices: indices,
            choiceIndex: indices[0],
            steps: [
              `Xét dấu đạo hàm ${dDef.name}'(${dDef.variable}) = ${dDef.expr}`,
              `Hàm số ${wantInc ? 'đồng biến khi f\'(x) ≥ 0' : 'nghịch biến khi f\'(x) ≤ 0'} → Chọn đáp án ${String.fromCharCode(65 + indices[0])}`
            ]
          };
        }
      }

      // Sign-changing roots of f'(x) -> Extrema count or Local Extrema locations
      const roots = findRootsOnInterval(df, -25, 25, 4000).map(snapNearRational);
      const localMaxX = [];
      const localMinX = [];
      for (const r of roots) {
        const eps = 1e-3;
        const dl = df(r - eps);
        const dr = df(r + eps);
        if (!Number.isFinite(dl) || !Number.isFinite(dr)) continue;
        if (dl > 1e-9 && dr < -1e-9) localMaxX.push(r);
        else if (dl < -1e-9 && dr > 1e-9) localMinX.push(r);
      }

      if (lowerTxt.includes('số điểm cực') || lowerTxt.includes('bao nhiêu điểm cực')) {
        const count =
          lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu')
            ? localMaxX.length
            : lowerTxt.includes('cực tiểu') && !lowerTxt.includes('cực đại')
              ? localMinX.length
              : localMaxX.length + localMinX.length;
        if (Array.isArray(choices) && choices.length > 0) {
          const idx = findChoiceIndexByCount(choices, count);
          if (idx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: idx,
              steps: [
                `Tìm nghiệm bội lẻ (đổi dấu) của ${dDef.name}'(${dDef.variable}) = ${dDef.expr}`,
                `Số điểm cực trị tương ứng là ${count}`
              ]
            };
          }
        } else {
          const s = String(count);
          return {
            ok: true,
            action: 'input',
            latex: s,
            plainNumeric: s,
            keystrokes: s.split(''),
            steps: [`Số nghiệm đổi dấu của đạo hàm ${dDef.expr} là ${count}`]
          };
        }
      }

      if (lowerTxt.includes('cực đại') || lowerTxt.includes('cực tiểu')) {
        const wantMax = lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu');
        const targetList = wantMax ? localMaxX : localMinX;
        if (Array.isArray(choices) && choices.length > 0) {
          const sel = [];
          for (const xVal of targetList) {
            const idx = findChoiceIndexByNumber(choices, xVal, 1e-3);
            if (idx !== -1 && !sel.includes(idx)) sel.push(idx);
          }
          if (sel.length === 0) {
            const noneIdx = choices.findIndex((c) => (c.content || c.latex || '').toLowerCase().includes('không'));
            if (noneIdx !== -1) sel.push(noneIdx);
          }
          if (sel.length > 0) {
            return {
              ok: true,
              action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndices: sel,
              choiceIndex: sel[0],
              steps: [`Xét sự đổi dấu của f'(x) = ${dDef.expr} → đạt ${wantMax ? 'cực đại' : 'cực tiểu'} tại x = ${targetList.join(', ')}`]
            };
          }
        } else if (targetList.length > 0) {
          const sym = numberToExactSymbolic(targetList[0], true, 3);
          if (sym) return { ok: true, action: 'input', ...sym, steps: [`Đạo hàm đổi dấu tại x = ${sym.latex}`] };
        }
      }
    }

    if (defs.length === 0) return null;
    const fDef = defs[0];
    const f = fDef.fn;

    // 0c. Monotonicity given f(x) ("đồng biến trên khoảng" / "nghịch biến trên khoảng")
    if ((lowerTxt.includes('đồng biến') || lowerTxt.includes('nghịch biến')) && Array.isArray(choices) && choices.length > 0) {
      const wantInc = lowerTxt.includes('đồng biến') && !lowerTxt.includes('nghịch biến');
      const valid = [];
      choices.forEach((ch, idx) => {
        const iv = parseIntervalChoice(ch.content || ch.latex || '');
        if (!iv) return;
        const a = Math.max(iv.lo, -30);
        const b = Math.min(iv.hi, 30);
        if (!(b > a)) return;
        const M = 64;
        let ok = true;
        let prevY = f(a + (b - a) * 1e-4);
        if (!Number.isFinite(prevY)) ok = false;
        for (let k = 1; k <= M && ok; k++) {
          const x = k === M ? b - (b - a) * 1e-4 : a + ((b - a) * k) / M;
          const y = f(x);
          if (!Number.isFinite(y) || Math.abs(y - prevY) > 1e4) { ok = false; break; }
          if (wantInc && !(y > prevY - 1e-12) || (!wantInc && !(y < prevY + 1e-12))) { ok = false; break; }
          if (Math.abs(y - prevY) < 1e-12) { ok = false; break; }
          prevY = y;
        }
        if (ok) {
          valid.push({ idx, span: (Number.isFinite(iv.hi) ? iv.hi : 1000) - (Number.isFinite(iv.lo) ? iv.lo : -1000) });
        }
      });
      if (valid.length > 0) {
        valid.sort((a, b) => b.span - a.span);
        const indices = valid.map((v) => v.idx);
        return {
          ok: true,
          action: multipleSelect ? 'multi_radio' : 'radio',
          choiceIndices: indices,
          choiceIndex: indices[0],
          steps: [
            `Xét chiều biến thiên của hàm số ${fDef.name}(${fDef.variable}) = ${fDef.expr}`,
            `Hàm số ${wantInc ? 'đồng biến' : 'nghịch biến'} trên khoảng đáp án ${String.fromCharCode(65 + indices[0])}`
          ]
        };
      }
    }

    // 1. Critical points ("điểm tới hạn" / "đạo hàm bằng 0 hoặc không xác định")
    if (
      slug === 'find-critical-points' ||
      lowerTxt.includes('điểm tới hạn') ||
      lowerTxt.includes('đạo hàm của') ||
      lowerTxt.includes('đạo hàm bằng 0') ||
      lowerTxt.includes('bằng $0$ hoặc không xác định') ||
      lowerTxt.includes('bằng 0 hoặc không xác định')
    ) {
      const hasBound = hasClosedInterval || hasOpenInterval || hasOneSidedBound;
      const searchLo = hasBound ? domLo : -20;
      const searchHi = hasBound ? domHi : 20;

      // Check if asking COUNT ("có bao nhiêu điểm" / "số điểm")
      if (lowerTxt.includes('bao nhiêu điểm') || lowerTxt.includes('số điểm')) {
        const critPts = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);
        const count = critPts.length;
        if (Array.isArray(choices) && choices.length > 0) {
          const idx = findChoiceIndexByCount(choices, count);
          if (idx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: idx,
              steps: [
                `Tìm các điểm x thuộc TXĐ mà f'(x) = 0 hoặc không xác định: {${critPts.map((x) => Number(x.toFixed(4))).join('; ')}}`,
                `Tổng cộng có ${count} điểm tới hạn`
              ]
            };
          }
        } else {
          const s = String(count);
          return {
            ok: true,
            action: 'input',
            latex: s,
            plainNumeric: s,
            keystrokes: s.split(''),
            steps: [`Số điểm tới hạn của hàm số là ${count}`]
          };
        }
      }

      if (Array.isArray(choices) && choices.length > 0) {
        const selected = [];
        choices.forEach((ch, idx) => {
          if (isNoneOfTheAboveChoice(ch)) return;
          const xVal = evalChoiceAsNumber(ch.content || ch.latex || ch.text || '');
          if (!Number.isFinite(xVal)) return;
          if (hasBound && (xVal <= domLo + 1e-7 || xVal >= domHi - 1e-7)) return;
          if (isCriticalPointOfFn(f, xVal)) selected.push(idx);
        });

        if (selected.length === 0) {
          const noneIdx = choices.findIndex((c) => isNoneOfTheAboveChoice(c));
          if (noneIdx !== -1) selected.push(noneIdx);
        }
        if (selected.length > 0) {
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndices: selected,
            choiceIndex: selected[0],
            steps: [
              `Xét hàm số ${fDef.name}(${fDef.variable}) = ${fDef.expr}`,
              `Kiểm tra f'(c) = 0 hoặc đạo hàm không xác định (điểm nhọn, điểm gãy, tiếp tuyến đứng) trong TXĐ`,
              `Chọn đáp án: ${selected.map((i) => String.fromCharCode(65 + i)).join(', ')}`
            ]
          };
        }
      } else {
        const critPts = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);
        if (critPts.length > 0) {
          const sym = numberToExactSymbolic(critPts[0], true, 3);
          if (sym) {
            return {
              ok: true,
              action: 'input',
              latex: sym.latex,
              plainNumeric: sym.plainNumeric,
              keystrokes: sym.keystrokes,
              steps: [`Điểm tới hạn của ${fDef.expr} là x = ${sym.latex}`]
            };
          }
        }
      }
    }

    // 2. Local Extrema ("đạt cực đại" / "đạt cực tiểu" / "số điểm cực trị")
    if (
      slug === 'critical-numbers' ||
      lowerTxt.includes('cực đại') ||
      lowerTxt.includes('cực tiểu') ||
      lowerTxt.includes('điểm cực trị')
    ) {
      const searchLo = hasClosedInterval || hasOpenInterval ? domLo : -20;
      const searchHi = hasClosedInterval || hasOpenInterval ? domHi : 20;
      const critPts = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);

      const maxPts = [];
      const minPts = [];
      for (const c of critPts) {
        const fc = f(c);
        if (!Number.isFinite(fc)) continue;
        const eps = 1e-3;
        const fl = f(c - eps);
        const fr = f(c + eps);
        if (!Number.isFinite(fl) || !Number.isFinite(fr)) continue;
        if (fc > fl + 1e-10 && fc > fr + 1e-10) maxPts.push({ x: c, y: fc });
        if (fc < fl - 1e-10 && fc < fr - 1e-10) minPts.push({ x: c, y: fc });
      }

      if (lowerTxt.includes('số điểm cực') || lowerTxt.includes('bao nhiêu điểm cực')) {
        const count =
          lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu')
            ? maxPts.length
            : lowerTxt.includes('cực tiểu') && !lowerTxt.includes('cực đại')
              ? minPts.length
              : maxPts.length + minPts.length;
        if (Array.isArray(choices) && choices.length > 0) {
          const idx = findChoiceIndexByCount(choices, count);
          if (idx !== -1) {
            return { ok: true, action: 'radio', choiceIndex: idx, steps: [`Số điểm cực trị của hàm ${fDef.expr} là ${count}`] };
          }
        }
      }

      const wantMax = lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu');
      const asksValue = lowerTxt.includes('giá trị cực đại') || lowerTxt.includes('giá trị cực tiểu');
      const matchingExtrema = wantMax ? maxPts : minPts;

      if (Array.isArray(choices) && choices.length > 0) {
        if (matchingExtrema.length === 0) {
          const noneIdx = choices.findIndex((c) => isNoneOfTheAboveChoice(c) || (c.content || c.latex || c.text || '').toLowerCase().includes('không'));
          if (noneIdx !== -1) {
            return {
              ok: true,
              action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndices: [noneIdx],
              choiceIndex: noneIdx,
              steps: [`Hàm ${fDef.expr} không đổi dấu đạo hàm phù hợp → Không có cực trị tương ứng`]
            };
          }
        }
        const selected = [];
        for (const ext of matchingExtrema) {
          const target = asksValue ? ext.y : ext.x;
          const idx = findChoiceIndexByNumber(choices, target, 1e-3);
          if (idx !== -1 && !selected.includes(idx)) selected.push(idx);
        }
        if (selected.length > 0) {
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndices: selected,
            choiceIndex: selected[0],
            steps: [
              `Xét các điểm tới hạn của ${fDef.expr}`,
              `Đạt ${wantMax ? 'cực đại' : 'cực tiểu'} tại x = ${matchingExtrema.map((e) => Number(e.x.toFixed(4))).join(', ')}`
            ]
          };
        }
      } else if (matchingExtrema.length > 0) {
        const ext = matchingExtrema[0];
        const target = asksValue ? ext.y : ext.x;
        const dec = detectRoundingDecimals(rawContent);
        const sym = dec !== null ? null : numberToExactSymbolic(target, true, 3, fDef.expr);
        const outLatex = dec !== null ? roundNumberHalfUp(target, dec) : sym.latex;
        const outPlain = dec !== null ? outLatex : sym.plainNumeric;
        const outKeys = dec !== null ? outLatex.split('') : sym.keystrokes;
        return {
          ok: true,
          action: 'input',
          latex: outLatex,
          plainNumeric: outPlain,
          keystrokes: outKeys,
          steps: [
            `Xét sự đổi dấu của đạo hàm hàm số ${fDef.expr}`,
            `Hàm số đạt ${wantMax ? 'cực đại' : 'cực tiểu'} tại x = ${Number(ext.x.toFixed(4))}, giá trị = ${Number(ext.y.toFixed(4))}`
          ]
        };
      }
    }

    // 3. Global Extrema ("giá trị lớn nhất" / "giá trị nhỏ nhất")
    if (
      slug === 'extreme-value-theorem' ||
      slug === 'extreme-values-from-graphs' ||
      lowerTxt.includes('giá trị lớn nhất') ||
      lowerTxt.includes('giá trị nhỏ nhất')
    ) {
      const wantMax = lowerTxt.includes('lớn nhất') && !lowerTxt.includes('nhỏ nhất');
      const asksXLocation =
        lowerTxt.includes('tại giá trị nào của') ||
        /giá trị(?:\s+nào)?\s+của\s*\$?[a-zA-Z]\$?/.test(lowerTxt) ||
        lowerTxt.includes('tại điểm x') ||
        lowerTxt.includes('tại x =') ||
        lowerTxt.includes('tại x=');

      const searchLo = hasClosedInterval ? domLo : -20;
      const searchHi = hasClosedInterval ? domHi : 20;
      const domInfo = hasClosedInterval
        ? { endpoints: [domLo, domHi], unboundedAbove: false, unboundedBelow: false }
        : analyzeDomainBoundaries(f, -40, 40, 5000);

      const cands = [...domInfo.endpoints];
      if (hasClosedInterval) cands.push(domLo, domHi);
      const crits = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);
      cands.push(...crits);
      for (let k = 0; k <= 1200; k++) {
        cands.push(searchLo + ((searchHi - searchLo) * k) / 1200);
      }

      let bestX = NaN;
      let bestY = wantMax ? -Infinity : Infinity;
      for (const x of cands) {
        if (hasClosedInterval && (x < domLo - 1e-9 || x > domHi + 1e-9)) continue;
        const y = f(x);
        if (!Number.isFinite(y)) continue;
        if (wantMax ? y > bestY : y < bestY) {
          bestY = y;
          bestX = x;
        }
      }

      if (!hasClosedInterval) {
        let noGlobalExtremum = wantMax ? domInfo.unboundedAbove : domInfo.unboundedBelow;
        for (const farX of [-200, -60, -25, 25, 60, 200]) {
          const fy = f(farX);
          if (Number.isFinite(fy)) {
            if (wantMax && fy > bestY + 0.1) noGlobalExtremum = true;
            if (!wantMax && fy < bestY - 0.1) noGlobalExtremum = true;
          }
        }
        // Horizontal asymptote never attained (e.g. 1/(x^2+1) -> infimum 0 as |x|->\infty, never reached!)
        if (!noGlobalExtremum && Number.isFinite(bestX) && Math.abs(bestX) > 19.5) {
          const signDir = bestX > 0 ? 1 : -1;
          const yFar1 = f(signDir * 50);
          const yFar2 = f(signDir * 150);
          if (Number.isFinite(yFar1) && Number.isFinite(yFar2)) {
            if (wantMax && yFar1 > bestY + 1e-9 && yFar2 > yFar1 + 1e-11) noGlobalExtremum = true;
            if (!wantMax && yFar1 < bestY - 1e-9 && yFar2 < yFar1 - 1e-11) noGlobalExtremum = true;
          }
        }

        if (noGlobalExtremum && Array.isArray(choices) && choices.length > 0) {
          const noneIdx = choices.findIndex((c) => isNoneOfTheAboveChoice(c));
          if (noneIdx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: noneIdx,
              steps: [`Hàm ${fDef.expr} không đạt ${wantMax ? 'GTLN' : 'GTNN'} hữu hạn trên miền xác định`]
            };
          }
        }
      }

      const targetVal = asksXLocation ? bestX : bestY;
      if (!Number.isFinite(targetVal)) return null;

      if (Array.isArray(choices) && choices.length > 0) {
        const idx = findChoiceIndexByNumber(choices, targetVal, 1e-2);
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [
              `Xét ${fDef.expr} ${hasClosedInterval ? `trên [${domLo}; ${domHi}]` : 'trên toàn tập xác định'}`,
              `Đạt ${wantMax ? 'GTLN' : 'GTNN'} bằng ${Number(bestY.toFixed(4))} tại x = ${Number(bestX.toFixed(4))}`
            ]
          };
        }
      } else {
        const dec = detectRoundingDecimals(rawContent);
        const sym = dec !== null ? null : numberToExactSymbolic(targetVal, true, 3, fDef.expr);
        const outLatex = dec !== null ? roundNumberHalfUp(targetVal, dec) : sym.latex;
        const outPlain = dec !== null ? outLatex : sym.plainNumeric;
        const outKeys = dec !== null ? outLatex.split('') : sym.keystrokes;
        return {
          ok: true,
          action: 'input',
          latex: outLatex,
          plainNumeric: outPlain,
          keystrokes: outKeys,
          steps: [
            `Xét ${fDef.expr} ${hasClosedInterval ? `trên [${domLo}; ${domHi}]` : 'trên tập xác định'}`,
            `Kết quả ${wantMax ? 'GTLN' : 'GTNN'}: ${outLatex}`
          ]
        };
      }
    }

    return null;
  }

  /**
   * CH3 Solver: Initial Value Problem f'(x) = expr, f(x0) = y0 -> find f(x1) OR full formula f(x)!
   */
  function solveInitialValueProblem(rawContent, choices = [], widgetType = 'expression') {
    if (!rawContent) return null;
    try {
      const cleaned = cleanLatex(rawContent).replace(/\$/g, ' ');
      const derivMatch = cleaned.match(
        /([fghyFGHsvSV])\s*(?:\\prime|'|'\s*|\^\{\s*\\prime\s*\}|\^\\prime)\s*\(\s*([a-zA-Z])\s*\)\s*=\s*([^,\n;]+?)(?:\s+v[àa]\s+|\s+biết\s+|\s+với\s+|\.\s+|\n|$)/i
      );
      if (!derivMatch) return null;

      const fnName = derivMatch[1];
      const variable = derivMatch[2];
      const derivExpr = derivMatch[3].replace(/\*\*/g, '').replace(/[.;,]+$/, '').trim();

      const withoutDeriv = cleaned.replace(derivMatch[0], ' ');
      // Match all fnName(arg) occurrences, with or without '= rhs'
      const callRegex = new RegExp(
        `${fnName}\\s*\\(\\s*([^)]+?)\\s*\\)(?:\\s*=\\s*(\\[\\[☃[^\\]]*\\]\\]|[^,;\n.?!]+))?`,
        'g'
      );

      let x0 = null;
      let y0 = null;
      let x1 = null;
      let asksFullFormula = false;

      for (const em of withoutDeriv.matchAll(callRegex)) {
        const argStr = em[1].trim();
        let rhs = (em[2] || '').trim().replace(/\s+(?:thì|Tính|tính|Tìm|tìm|Giá|giá).*$/, '').trim();

        if (rhs && !rhs.startsWith('[[☃') && rhs !== '?') {
          try {
            const parsedX0 = evalConstantLatex(argStr);
            const parsedY0 = evalConstantLatex(rhs);
            if (Number.isFinite(parsedX0) && Number.isFinite(parsedY0)) {
              x0 = parsedX0;
              y0 = parsedY0;
            }
          } catch (_) {}
        } else if (argStr === variable) {
          asksFullFormula = true;
        } else {
          try {
            const parsedX1 = evalConstantLatex(argStr);
            if (Number.isFinite(parsedX1)) x1 = parsedX1;
          } catch (_) {}
        }
      }

      if (x0 === null || y0 === null) return null;

      // Subcase A: Asking for full function formula f(x) = F(x) + C!
      if (asksFullFormula && x1 === null) {
        const antiRes = solveIntegralLatex(`\\int (${derivExpr}) d${variable}`, { hasPlusCOutside: true });
        if (antiRes && antiRes.ok && typeof antiRes.evaluate === 'function') {
          const baseAtX0 = antiRes.evaluate(x0);
          if (Number.isFinite(baseAtX0)) {
            const cVal = y0 - baseAtX0;
            if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
              const idx = choices.findIndex((ch) => {
                try {
                  let s = stripMarkdownMathDelimiters(ch.content || ch.latex || '');
                  const eq = s.match(/^(?:[a-zA-Z]\s*\(\s*[a-zA-Z]\s*\)|y)\s*=\s*(.+)$/);
                  if (eq) s = eq[1];
                  const fn = compileGeneralMathFn(s, [variable]);
                  return [0.7, 1.8].every((pt) => Math.abs(fn({ [variable]: pt }) - (antiRes.evaluate(pt) + cVal)) < 1e-4);
                } catch (_) {
                  return false;
                }
              });
              if (idx !== -1) {
                return {
                  ok: true,
                  action: 'radio',
                  choiceIndex: idx,
                  steps: [
                    `Nguyên hàm của ${derivExpr} là F(${variable}) = ${antiRes.latex} + C`,
                    `Thay ${fnName}(${x0}) = ${y0} tìm hằng số C → Chọn đáp án ${String.fromCharCode(65 + idx)}`
                  ]
                };
              }
            }

            let fullLatex = antiRes.latex;
            const fullKeys = [...antiRes.keystrokes];
            if (Math.abs(cVal) > 1e-9) {
              const cSym = numberToExactSymbolic(cVal, true, 3, rawContent);
              if (cSym) {
                if (cVal < 0) {
                  fullLatex += cSym.latex;
                  fullKeys.push(...cSym.keystrokes);
                } else {
                  fullLatex += `+${cSym.latex}`;
                  fullKeys.push('+', ...cSym.keystrokes);
                }
              }
            }
            return {
              ok: true,
              action: 'input',
              latex: fullLatex,
              plainNumeric: fullLatex,
              keystrokes: fullKeys,
              steps: [
                `Nguyên hàm của ${derivExpr} là F(${variable}) = ${antiRes.latex} + C`,
                `Từ ${fnName}(${x0}) = ${y0} ⇒ C = ${Number(cVal.toFixed(5))} ⇒ ${fnName}(${variable}) = ${fullLatex}`
              ]
            };
          }
        }
        return null;
      }

      if (x1 === null) return null;
      let ans = NaN;
      // Priority 1: Symbolic antiderivative F(x1) - F(x0) + y0 (handles singularities like 81/x^4 across x=0 AND large e^8!)
      try {
        const symAnti = solveIntegralLatex(`\\int (${derivExpr}) d${variable}`, { hasPlusCOutside: true });
        if (symAnti && symAnti.ok && typeof symAnti.evaluate === 'function') {
          const v0 = symAnti.evaluate(x0);
          const v1 = symAnti.evaluate(x1);
          if (Number.isFinite(v0) && Number.isFinite(v1)) {
            ans = y0 + (v1 - v0);
          }
        }
      } catch (_) {}
      // Priority 2: Numerical Gauss-Legendre integration fallback
      if (!Number.isFinite(ans)) {
        const df = compileGeneralMathFn(derivExpr, [variable]);
        const bps = extractAbsBreakpoints(derivExpr, variable, Math.min(x0, x1), Math.max(x0, x1));
        const delta = piecewiseSmoothIntegrate((v) => df({ [variable]: v }), x0, x1, bps, 48);
        ans = y0 + delta;
      }
      if (!Number.isFinite(ans)) return null;

      if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
        const idx = findChoiceIndexByNumber(choices, ans, 1e-3);
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [
              `Áp dụng công thức Newton-Leibniz: ${fnName}(${x1}) = ${fnName}(${x0}) + ∫ (${derivExpr}) d${variable}`,
              `Giá trị tìm được = ${Number(ans.toFixed(5))} → Chọn đáp án ${String.fromCharCode(65 + idx)}`
            ]
          };
        }
      }

      const dec = detectRoundingDecimals(rawContent);
      if (dec !== null) {
        const decStr = roundNumberHalfUp(ans, dec);
        return {
          ok: true,
          action: 'input',
          latex: decStr,
          plainNumeric: decStr,
          keystrokes: decStr.split(''),
          steps: [`Tính ${fnName}(${x1}) = ${decStr}`]
        };
      }

      const ctx = `${derivExpr} ${rawContent}`;
      const sym = numberToExactSymbolic(ans, true, 3, ctx);
      if (!sym) return null;

      return {
        ok: true,
        action: 'input',
        latex: sym.latex,
        plainNumeric: sym.plainNumeric,
        keystrokes: sym.keystrokes,
        steps: [
          `Áp dụng công thức Newton-Leibniz: ${fnName}(${x1}) = ${fnName}(${x0}) + ∫ (${derivExpr}) d${variable}`,
          `Kết quả: ${sym.latex}`
        ]
      };
    } catch (_) {
      return null;
    }
  }

  function getCrossSectionSymbolicCoeff(lowerTxt) {
    if (lowerTxt.includes('tam giác đều')) return { frac: new Frac(1n, 4n), radical: '\\sqrt{3}', num: Math.sqrt(3) / 4 };
    if (lowerTxt.includes('một phần tư hình tròn') || lowerTxt.includes('1/4 hình tròn')) return { frac: new Frac(1n, 4n), radical: '\\pi', num: Math.PI / 4 };
    if (lowerTxt.includes('nửa hình tròn') || lowerTxt.includes('nửa đường tròn') || lowerTxt.includes('bán nguyệt')) {
      if (lowerTxt.includes('bán kính nằm trong') && !lowerTxt.includes('đường kính')) return { frac: new Frac(1n, 2n), radical: '\\pi', num: Math.PI / 2 };
      return { frac: new Frac(1n, 8n), radical: '\\pi', num: Math.PI / 8 };
    }
    if (lowerTxt.includes('cạnh huyền')) return { frac: new Frac(1n, 4n), radical: '', num: 0.25 };
    if (lowerTxt.includes('tam giác vuông') || lowerTxt.includes('đường chéo')) return { frac: new Frac(1n, 2n), radical: '', num: 0.5 };
    return { frac: new Frac(1n, 1n), radical: '', num: 1 };
  }

  function formatCoeffWithRadical(frac, radical) {
    const f = frac;
    const neg = f.isNegative() ? '-' : '';
    const n = f.n < 0n ? -f.n : f.n;
    const d = f.d;
    if (radical) {
      const numStr = n === 1n ? radical : `${n}${radical}`;
      return d === 1n ? `${neg}${numStr}` : `${neg}\\frac{${numStr}}{${d}}`;
    }
    if (d === 1n) return `${neg}${n}`;
    return `${neg}\\frac{${n}}{${d}}`;
  }

  /**
   * CH3 Solver: Area Between Curves & Volumes of Known Cross-Sections (supports both dx and dy!)
   */
  function solveAreaAndVolume(rawContent, choices, widgetType, slug, graphAlts = []) {
    if (!rawContent) return null;
    const lowerTxt = cleanLatex(rawContent).toLowerCase().replace(/[$*]/g, '').replace(/\\text\{([^}]*)\}/g, '$1');

    const isArea =
      slug?.includes('area-between') ||
      lowerTxt.includes('diện tích của hình phẳng') ||
      lowerTxt.includes('diện tích hình phẳng') ||
      lowerTxt.includes('diện tích miền') ||
      lowerTxt.includes('tổng diện tích của hai hình phẳng') ||
      lowerTxt.includes('tổng diện tích');
    const isVolume =
      slug?.includes('volumes-') ||
      lowerTxt.includes('thể tích');

    if (!isArea && !isVolume) return null;

    const perpOy = lowerTxt.includes('vuông góc với trục oy') || lowerTxt.includes('vuông góc với trục tung');
    const firstQuadrant = lowerTxt.includes('góc phần tư thứ nhất') || lowerTxt.includes('góc phần tư thứ 1');
    const secondQuadrant = lowerTxt.includes('góc phần tư thứ hai') || lowerTxt.includes('góc phần tư thứ 2');
    const thirdQuadrant = lowerTxt.includes('góc phần tư thứ ba') || lowerTxt.includes('góc phần tư thứ 3');
    const fourthQuadrant = lowerTxt.includes('góc phần tư thứ tư') || lowerTxt.includes('góc phần tư thứ 4');
    const hasBothAxes = lowerTxt.includes('các trục tọa độ') || lowerTxt.includes('hai trục tọa độ');
    const hasOxAxis = hasBothAxes || lowerTxt.includes('trục hoành') || (lowerTxt.includes('trục ox') && (!isVolume || perpOy || rawContent.split(/ox/i).length - 1 >= 2));
    const hasOyAxis = hasBothAxes || (lowerTxt.includes('trục tung') && !perpOy) || (lowerTxt.includes('trục oy') && rawContent.split(/oy/i).length - 1 >= (perpOy ? 2 : 1));
    const preferredDiffVar = perpOy ? 'y' : 'x';

    // 0a. Symbolic implicit triangle through (0; a) and (b; 0) with Ox & Oy!
    if (isVolume && widgetType === 'expression') {
      const symPtY = rawContent.match(/\(\s*0\s*[;,]\s*([a-zA-Z])\s*\)/);
      const symPtX = rawContent.match(/\(\s*([a-zA-Z])\s*[;,]\s*0\s*\)/);
      if (symPtY && symPtX) {
        const ySym = symPtY[1];
        const xSym = symPtX[1];
        const sc = getCrossSectionSymbolicCoeff(lowerTxt);
        const totalFrac = sc.frac.mul(new Frac(1n, 3n));
        const coeffTex = formatCoeffWithRadical(totalFrac, sc.radical);
        // perpOy: \int_0^ySym K * (xSym*(1 - y/ySym))^2 dy = (K/3) * ySym * xSym^2
        // perpOx: \int_0^xSym K * (ySym*(1 - x/xSym))^2 dx = (K/3) * xSym * ySym^2
        const varPart = perpOy ? `${ySym}${xSym}^2` : `${xSym}${ySym}^2`;
        const latex = `${coeffTex}${varPart}`;
        return {
          ok: true,
          action: 'input',
          latex,
          plainNumeric: latex,
          keystrokes: latexToKeystrokes(latex),
          steps: [
            `Tam giác giới hạn bởi trục tọa độ và đường thẳng qua (0; ${ySym}), (${xSym}; 0)`,
            `Thể tích thiết diện vuông góc ${perpOy ? 'Oy' : 'Ox'}: V = ${latex}`
          ]
        };
      }
    }

    // 0b. Implicit ellipse/circle Ax^2 + By^2 = C
    const ellipseMatch = cleanLatex(rawContent).match(/(\d*)\s*x\^\{?2\}?\s*\+\s*(\d*)\s*y\^\{?2\}?\s*=\s*(\d+)/);
    if (isVolume && ellipseMatch) {
      const A = Number(ellipseMatch[1] || '1');
      const B = Number(ellipseMatch[2] || '1');
      const C = Number(ellipseMatch[3]);
      const hi = perpOy ? Math.sqrt(C / B) : Math.sqrt(C / A);
      const lo = firstQuadrant ? 0 : -hi;
      const spanMul = firstQuadrant ? 1 : 2;
      const spanFn = perpOy
        ? (u) => spanMul * Math.sqrt(Math.max(0, (C - B * u * u) / A))
        : (u) => spanMul * Math.sqrt(Math.max(0, (C - A * u * u) / B));

      const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
      const vol = numericIntegrate((u) => mult(spanFn(u), u), lo, hi, 64);

      return buildAreaOrVolumeResult(
        vol,
        choices,
        widgetType,
        rawContent,
        [
          `Từ phương trình ${A}x² + ${B}y² = ${C}, tính độ dài cạnh đáy thiết diện vuông góc trục ${perpOy ? 'Oy' : 'Ox'}`,
          `Tích phân diện tích thiết diện từ ${Number(lo.toFixed(3))} đến ${Number(hi.toFixed(3))} → V = ${Number(vol.toFixed(5))}`
        ],
        {},
        preferredDiffVar
      );
    }

    // 0c. Implicit parabola x^2 = k*y (with y = H) OR y^2 = k*x (with x = H)!
    if (isVolume) {
      const clAll = cleanLatex(rawContent);
      const paraX2 = clAll.match(/x\^\{?2\}?\s*=\s*(\d+(?:\.\d+)?)\s*\*?\s*y/);
      const paraY2 = clAll.match(/y\^\{?2\}?\s*=\s*(\d+(?:\.\d+)?)\s*\*?\s*x/);
      if (paraX2) {
        const k = Number(paraX2[1]);
        const yLineM = clAll.match(/y\s*=\s*([+-]?\d+(?:\.\d+)?)/);
        if (yLineM && Number(yLineM[1]) > 0) {
          const H = Number(yLineM[1]);
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          let vol;
          if (perpOy) {
            // x = +-sqrt(k*y), width s(y) = 2*sqrt(k*y) for y in [0, H]
            vol = numericIntegrate((y) => mult(2 * Math.sqrt(Math.max(0, k * y)), y), 0, H, 64);
          } else {
            const xLim = Math.sqrt(k * H);
            vol = numericIntegrate((x) => mult(Math.max(0, H - (x * x) / k), x), -xLim, xLim, 64);
          }
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Parabol x² = ${k}y cắt y = ${H}, thiết diện vuông góc ${perpOy ? 'Oy' : 'Ox'}`,
            `Thể tích V = ${Number(vol.toFixed(5))}`
          ], {}, preferredDiffVar);
        }
      } else if (paraY2) {
        const k = Number(paraY2[1]);
        const xLineM = clAll.match(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/);
        if (xLineM && Number(xLineM[1]) > 0) {
          const H = Number(xLineM[1]);
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          let vol;
          if (!perpOy) {
            vol = numericIntegrate((x) => mult(2 * Math.sqrt(Math.max(0, k * x)), x), 0, H, 64);
          } else {
            const yLim = Math.sqrt(k * H);
            vol = numericIntegrate((y) => mult(Math.max(0, H - (y * y) / k), y), -yLim, yLim, 64);
          }
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Parabol y² = ${k}x cắt x = ${H}, thiết diện vuông góc ${perpOy ? 'Oy' : 'Ox'}`,
            `Thể tích V = ${Number(vol.toFixed(5))}`
          ], {}, preferredDiffVar);
        }
      }
    }

    // Parse all math blocks to separate:
    //  - yFuncs: y = f(x), f(x) = ..., g(x) = ..., Ax + By = C
    //  - xFuncs: x = h(y) (explicit functions of y)
    //  - xConsts: x = c (vertical lines)
    //  - yConsts: y = c (horizontal lines)
    const yFuncs = [];
    const xFuncs = [];
    const xConsts = [];
    const yConsts = [];
    const customFns = {};

    const mathBlocks = Array.from(String(rawContent).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of mathBlocks) {
      const cleaned = cleanLatex(blk);
      if (cleaned.includes('\\int') || cleaned.includes('?')) continue;

      const namedM = cleaned.match(/^([fghFGH])\s*\(\s*([xy])\s*\)\s*=\s*(.+)$/);
      if (namedM) {
        const name = namedM[1];
        const v = namedM[2];
        const expr = namedM[3].trim();
        try {
          const fn = compileGeneralMathFn(expr, [v]);
          const wrapped = (val) => fn({ [v]: val });
          customFns[name] = wrapped;
          if (v === 'x') yFuncs.push({ name, expr, fn: wrapped });
          else xFuncs.push({ name, expr, fn: wrapped });
        } catch (_) {}
        continue;
      }

      // Implicit line Ax + By = C (e.g. x + y = 1, 2x + 3y = 6)
      const lineEq = cleaned.match(/^([+-]?\d*\.?\d*)\s*x\s*([+-]\s*\d*\.?\d*)\s*y\s*=\s*([+-]?\d+(?:\.\d+)?)$/);
      if (lineEq) {
        const parseC = (s) => {
          const t = s.replace(/\s+/g, '');
          if (!t || t === '+') return 1;
          if (t === '-') return -1;
          return Number(t);
        };
        const A = parseC(lineEq[1]), B = parseC(lineEq[2]), C = Number(lineEq[3]);
        if (Number.isFinite(A) && Number.isFinite(B) && Number.isFinite(C) && Math.abs(A) > 1e-9 && Math.abs(B) > 1e-9) {
          yFuncs.push({ name: 'line', expr: `(${C}-${A}*x)/${B}`, fn: (x) => (C - A * x) / B });
          xFuncs.push({ name: 'line', expr: `(${C}-${B}*y)/${A}`, fn: (y) => (C - B * y) / A });
          continue;
        }
      }

      const yEq = cleaned.match(/^y\s*=\s*(.+)$/);
      if (yEq) {
        const expr = yEq[1].trim();
        try {
          const cVal = evalConstantLatex(expr);
          if (Number.isFinite(cVal)) {
            yConsts.push(cVal);
            yFuncs.push({ name: 'y', expr, fn: () => cVal, isConst: true, constVal: cVal });
            continue;
          }
        } catch (_) {}
        try {
          const fn = compileGeneralMathFn(expr, ['x']);
          yFuncs.push({ name: 'y', expr, fn: (x) => fn({ x }) });
        } catch (_) {}
        continue;
      }

      const xEq = cleaned.match(/^x\s*=\s*(.+)$/);
      if (xEq) {
        const expr = xEq[1].trim();
        try {
          const cVal = evalConstantLatex(expr);
          if (Number.isFinite(cVal)) {
            xConsts.push(cVal);
            continue;
          }
        } catch (_) {}
        try {
          const fn = compileGeneralMathFn(expr, ['y']);
          xFuncs.push({ name: 'x', expr, fn: (y) => fn({ y }) });
        } catch (_) {}
      }
    }

    // 0d. Symbolic unnamed f, g volume integral radio choice matcher (e.g. x5627033aa470946e, x882905f9f4c7a7f3)!
    if (
      isVolume &&
      widgetType === 'radio' &&
      Array.isArray(choices) &&
      choices.length >= 2 &&
      yFuncs.filter((u) => !u.isConst).length === 0 &&
      xFuncs.length === 0
    ) {
      const altJoined = (graphAlts || []).join(' ').replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');
      // Extract symbolic bounds for x and y from rawContent & graphAlts
      let expXLo = '0', expXHi = null, expYLo = '0', expYHi = null;
      const betweenX = altJoined.match(/between\s+x\s*=\s*([a-zA-Z0-9-]+)\s+and\s+x\s*=\s*([a-zA-Z0-9-]+)/i);
      if (betweenX) { expXLo = betweenX[1]; expXHi = betweenX[2]; }
      const betweenY = altJoined.match(/between\s+y\s*=\s*([a-zA-Z0-9-]+)\s+and\s+y\s*=\s*([a-zA-Z0-9-]+)/i);
      if (betweenY) { expYLo = betweenY[1]; expYHi = betweenY[2]; }
      // Check "(c, d)" intersection point with origin "(0, 0)" / "gốc tọa độ"
      const ptSymM = altJoined.match(/(?:điểm|point)\s*\(\s*([a-zA-Z])\s*[;,]\s*([a-zA-Z])\s*\)/i);
      if (ptSymM) {
        if (!expXHi) expXHi = ptSymM[1];
        if (!expYHi) expYHi = ptSymM[2];
      }
      // Check "đường thẳng $x = p$"
      const xSymLine = rawContent.match(/\$x\s*=\s*([a-zA-Z])\$/);
      if (xSymLine && !expXHi) expXHi = xSymLine[1];
      const ySymLine = rawContent.match(/\$y\s*=\s*([a-zA-Z])\$/);
      if (ySymLine && !expYHi) expYHi = ySymLine[1];

      const wantVar = perpOy ? 'y' : 'x';
      const wantLo = perpOy ? expYLo : expXLo;
      const wantHi = perpOy ? expYHi : expXHi;
      const isRect = lowerTxt.includes('hình chữ nhật');
      const sc = getCrossSectionSymbolicCoeff(lowerTxt);

      let bestIdx = -1;
      let bestScore = -1;
      choices.forEach((ch, idx) => {
        const raw = cleanLatex(stripMarkdownMathDelimiters(ch.content || ch.latex || ''));
        if (!raw.includes('\\int')) return;
        let score = 0;
        const hasVar = new RegExp(`d${wantVar}\\b`).test(raw);
        if (!hasVar) return;
        score += 10;

        // Check bounds _lo ^hi
        const intB = raw.match(/\\int(?:_\{?([^}\^\s]+)\}?|\^\{?([^}_\s]+)\}?)(?:_\{?([^}\^\s]+)\}?|\^\{?([^}_\s]+)\}?)?/);
        const loM = raw.match(/\\int[^d]*?_\{?([^}\^\s]+)\}?/);
        const hiM = raw.match(/\\int[^d]*?\^\{?([^}_\s]+)\}?/);
        if (wantLo && loM && loM[1] === wantLo) score += 8;
        if (wantHi && hiM && hiM[1] === wantHi) score += 8;

        // Check square vs rectangle
        const hasSq = /\^\s*\{?2\}?/.test(raw);
        if (isRect && !hasSq) score += 8;
        if (!isRect && hasSq) score += 8;

        // Check front multiplier (1, 1/2, 1/4, sqrt(3)/4, pi/8)
        const beforeInt = raw.slice(0, raw.indexOf('\\int')).trim();
        let coeffVal = 1;
        if (beforeInt) {
          try {
            coeffVal = compileGeneralMathFn(beforeInt, [])({});
          } catch (_) {}
        }
        if (Math.abs(coeffVal - sc.num) < 1e-4) score += 12;
        else score -= 12;

        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });

      if (bestIdx !== -1 && bestScore >= 20) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: bestIdx,
          steps: [
            `Thiết diện vuông góc trục ${perpOy ? 'Oy (tích phân theo dy)' : 'Ox (tích phân theo dx)'}, hệ số diện tích k = ${Number(sc.num.toFixed(4))}`,
            `Đối chiếu cận tích phân [${wantLo}; ${wantHi || '?'}] và biểu thức → Chọn đáp án ${String.fromCharCode(65 + bestIdx)}`
          ]
        };
      }
      const noneChoiceIdx = choices.findIndex((c) => /không phải các đáp án trên|không có đáp án nào|none of the above/i.test(c.content || c.latex || c.text || ''));
      if (noneChoiceIdx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: noneChoiceIdx,
          steps: [
            `Không có tích phân nào khớp đúng hệ số k = ${Number(sc.num.toFixed(4))} và biến ${wantVar}`,
            `Chọn đáp án "${choices[noneChoiceIdx].text || 'Không phải các đáp án trên'}"`
          ]
        };
      }
    }

    if (hasOxAxis && !yConsts.some((c) => Math.abs(c) < 1e-9)) {
      yConsts.push(0);
      yFuncs.push({ name: 'Ox', expr: '0', fn: () => 0, isConst: true, constVal: 0 });
    }
    if ((hasOyAxis || firstQuadrant || fourthQuadrant) && !xConsts.some((c) => Math.abs(c) < 1e-9)) {
      xConsts.push(0);
    }

    // 0e. Exact symbolic exponential volume: y = c*e^{k*x}, Ox, Oy, x = d -> exact expression with e (e.g. x8dbac920177e3eef)!
    if (isVolume && !perpOy && widgetType === 'expression' && xConsts.length >= 2) {
      const nonConstY = yFuncs.filter((u) => !u.isConst);
      if (nonConstY.length === 1) {
        const expM = cleanLatex(nonConstY[0].expr).match(/^([+-]?\d*\.?\d*)?\s*\*?\s*e\^\s*\{?\s*([+-]?\d*\.?\d*)?\s*\*?\s*x\s*\}?$/);
        if (expM) {
          const cStr = (expM[1] || '').trim();
          const kStr = (expM[2] || '').trim();
          const cF = !cStr || cStr === '+' ? new Frac(1n, 1n) : cStr === '-' ? new Frac(-1n, 1n) : Frac.fromNumberString(cStr);
          const kF = !kStr || kStr === '+' ? new Frac(1n, 1n) : kStr === '-' ? new Frac(-1n, 1n) : Frac.fromNumberString(kStr);
          const a = Math.min(...xConsts.slice(-2));
          const b = Math.max(...xConsts.slice(-2));
          const aF = floatToFrac(a, 100, 1e-6);
          const bF = floatToFrac(b, 100, 1e-6);
          if (cF && kF && aF && bF && !kF.isZero()) {
            const sc = getCrossSectionSymbolicCoeff(lowerTxt);
            const twoK = kF.mul(new Frac(2n, 1n));
            const leadFrac = sc.frac.mul(cF).mul(cF).div(twoK);
            const eB = twoK.mul(bF);
            const eA = twoK.mul(aF);
            const fmtExp = (ef) => (ef.isZero() ? '1' : ef.equals(new Frac(1n, 1n)) ? 'e' : `e^{${ef.toLatex()}}`);
            let latex;
            if (leadFrac.isNegative()) {
              latex = `${formatCoeffWithRadical(leadFrac.neg(), sc.radical)}(${fmtExp(eA)}-${fmtExp(eB)})`;
            } else {
              latex = `${formatCoeffWithRadical(leadFrac, sc.radical)}(${fmtExp(eB)}-${fmtExp(eA)})`;
            }
            return {
              ok: true,
              action: 'input',
              latex,
              plainNumeric: latex,
              keystrokes: latexToKeystrokes(latex),
              steps: [
                `Tích phân chính xác V = ∫_${a}^${b} K·(${nonConstY[0].expr})² dx`,
                `Kết quả biểu thức chính xác: ${latex}`
              ]
            };
          }
        }
      }
    }

    // Also parse explicit closed-interval bracket bounds like "trên đoạn [-1; 1]" or "[-2, 3]"
    // AND open/closed domain constraints like "0 < x < \pi", "0 \le x \le 2\pi", "khoảng (0; \pi)"!
    const withoutWidgets = String(rawContent).replace(/\[\[☃[^\]]*\]\]/g, '');
    let domXLo = null, domXHi = null, domYLo = null, domYHi = null;
    const cleanedNoW = cleanLatex(withoutWidgets).replace(/\$/g, ' ');
    const ineqDomM =
      cleanedNoW.match(/([+-]?(?:\\frac\{[^}]+\}\{[^}]+\}|[0-9.\\pi*/+-]+))\s*(?:\\le|<=|<)\s*([xy])\s*(?:\\le|<=|<)\s*([+-]?(?:\\frac\{[^}]+\}\{[^}]+\}|[0-9.\\pi*/+-]+))/) ||
      cleanedNoW.match(/khoảng\s*\(\s*([^;),]+)\s*[;,]\s*([^)]+)\s*\)/i);
    if (ineqDomM) {
      try {
        const isKhoang = ineqDomM.length === 3;
        const vName = isKhoang ? (xFuncs.length >= 1 && yFuncs.filter((f) => !f.isConst).length === 0 ? 'y' : 'x') : ineqDomM[2];
        const dLo = evalConstantLatex(isKhoang ? ineqDomM[1] : ineqDomM[1]);
        const dHi = evalConstantLatex(isKhoang ? ineqDomM[2] : ineqDomM[3]);
        if (Number.isFinite(dLo) && Number.isFinite(dHi) && dHi > dLo) {
          if (vName === 'y') { domYLo = dLo; domYHi = dHi; }
          else { domXLo = dLo; domXHi = dHi; }
        }
      } catch (_) {}
    }

    const bracketIntervalMatch = withoutWidgets.match(/\[\s*([^;\],$]+)\s*[;,]\s*([^\]$]+)\s*\]/);
    if (bracketIntervalMatch) {
      try {
        const bLo = evalConstantLatex(bracketIntervalMatch[1]);
        const bHi = evalConstantLatex(bracketIntervalMatch[2]);
        if (Number.isFinite(bLo) && Number.isFinite(bHi) && bHi > bLo) {
          if (xFuncs.length >= 1 && yFuncs.filter((f) => !f.isConst).length === 0) {
            yConsts.push(bLo, bHi);
          } else {
            xConsts.push(bLo, bHi);
          }
        }
      } catch (_) {}
    }

    // Case A: Curves given as x = h1(y), x = h2(y) (or perpOy with xFuncs!)
    if (xFuncs.length >= 1 && (yFuncs.filter((f) => !f.isConst).length === 0 || (perpOy && xFuncs.length + xConsts.length >= 2))) {
      const h1 = xFuncs[0].fn;
      const h2 = xFuncs.length >= 2 ? xFuncs[1].fn : () => (xConsts.length > 0 ? xConsts[0] : 0);
      let cBound = null, dBound = null;
      if (yConsts.length >= 2) {
        cBound = Math.min(...yConsts.slice(-2));
        dBound = Math.max(...yConsts.slice(-2));
      } else {
        const yScanLo = domYLo !== null ? domYLo : (firstQuadrant ? 0 : -15);
        const yScanHi = domYHi !== null ? domYHi : 20;
        const roots = findRootsOnInterval((y) => h1(y) - h2(y), yScanLo, yScanHi, 5000);
        if (roots.length >= 2) {
          cBound = roots[0];
          dBound = roots[roots.length - 1];
        } else if (roots.length === 1 && yConsts.length === 1) {
          cBound = Math.min(roots[0], yConsts[0]);
          dBound = Math.max(roots[0], yConsts[0]);
        }
      }
      if (cBound !== null && dBound !== null && dBound > cBound) {
        const intRoots = findRootsOnInterval((y) => h1(y) - h2(y), cBound, dBound, 3000);
        if (isArea) {
          const areaVal = piecewiseSmoothIntegrate((y) => Math.abs(h1(y) - h2(y)), cBound, dBound, intRoots, 48);
          return buildAreaOrVolumeResult(areaVal, choices, widgetType, rawContent, [
            `Xác định miền theo biến y ∈ [${Number(cBound.toFixed(4))}; ${Number(dBound.toFixed(4))}]`,
            `Tính S = ∫ |x₁(y) - x₂(y)| dy = ${Number(areaVal.toFixed(5))}`
          ], customFns, 'y');
        }
        if (isVolume) {
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          const vol = piecewiseSmoothIntegrate((y) => mult(Math.abs(h1(y) - h2(y)), y), cBound, dBound, intRoots, 48);
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Độ dài đáy thiết diện vuông góc Oy: s(y) = |x₁(y) - x₂(y)|`,
            `Thể tích V = ∫ A(y) dy = ${Number(vol.toFixed(5))}`
          ], customFns, 'y');
        }
      }
    }

    // Case B: Volume with cross-sections perpendicular to Oy when curves are given as y = f(x)!
    if (isVolume && perpOy && yFuncs.length >= 1) {
      const nonConstY = yFuncs.filter((u) => !u.isConst);
      if (nonConstY.length >= 1) {
        const mainF = nonConstY[0].fn;
        // Determine x-window and y-window of the bounded region
        let xLo = firstQuadrant ? 0 : -12;
        let xHi = 12;
        if (xConsts.length >= 2) {
          xLo = Math.min(...xConsts);
          xHi = Math.max(...xConsts);
        } else if (xConsts.length === 1 && yConsts.length >= 1) {
          const rts = findRootsOnInterval((x) => mainF(x) - yConsts[0], firstQuadrant ? 0 : -15, 20, 4000);
          if (rts.length >= 1) {
            const allX = [xConsts[0], ...rts];
            xLo = Math.min(...allX);
            xHi = Math.max(...allX);
          }
        } else if (yConsts.length >= 1 && nonConstY.length === 1) {
          const rts = findRootsOnInterval((x) => mainF(x) - yConsts[0], firstQuadrant ? 0 : -15, 20, 4000);
          if (rts.length >= 2) {
            xLo = rts[0];
            xHi = rts[rts.length - 1];
          }
        } else if (nonConstY.length >= 2) {
          const rts = findRootsOnInterval((x) => nonConstY[0].fn(x) - nonConstY[1].fn(x), firstQuadrant ? 0 : -15, 20, 4000);
          if (rts.length >= 2) {
            xLo = rts[0];
            xHi = rts[rts.length - 1];
          }
        }

        // Sample y range on [xLo, xHi]
        let yMin = Infinity, yMax = -Infinity;
        const activeCurves = nonConstY.length >= 2 ? [nonConstY[0].fn, nonConstY[1].fn] : [mainF, () => (yConsts[0] ?? 0)];
        for (let k = 0; k <= 400; k++) {
          const x = xLo + ((xHi - xLo) * k) / 400;
          for (const cf of activeCurves) {
            const yv = cf(x);
            if (Number.isFinite(yv)) {
              if (yv < yMin) yMin = yv;
              if (yv > yMax) yMax = yv;
            }
          }
        }
        if (yConsts.length >= 2) {
          yMin = Math.min(...yConsts);
          yMax = Math.max(...yConsts);
        }
        if (firstQuadrant && yMin < 0) yMin = 0;

        if (Number.isFinite(yMin) && Number.isFinite(yMax) && yMax > yMin) {
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          const spanAtY = (y) => {
            const xs = [...xConsts.filter((c) => c >= xLo - 1e-7 && c <= xHi + 1e-7)];
            for (const cf of nonConstY) {
              const rts = findRootsOnInterval((x) => cf.fn(x) - y, xLo, xHi, 600);
              xs.push(...rts);
            }
            if (xs.length < 2) return 0;
            return Math.max(...xs) - Math.min(...xs);
          };
          const vol = numericIntegrate((y) => mult(spanAtY(y), y), yMin, yMax, 64);
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Đổi biến sang y ∈ [${Number(yMin.toFixed(3))}; ${Number(yMax.toFixed(3))}] cho thiết diện vuông góc trục Oy`,
            `Thể tích V = ∫ A(y) dy = ${Number(vol.toFixed(5))}`
          ], customFns, 'y');
        }
      }
    }

    // Case C: Standard x-integration for y = f1(x) and y = f2(x)
    if (yFuncs.length < 1) return null;
    const f1 = yFuncs[0].fn;
    const f2 = yFuncs.length >= 2 ? yFuncs[1].fn : () => 0;

    let a = null, b = null;
    if (xConsts.length >= 2) {
      a = Math.min(...xConsts.slice(-2));
      b = Math.max(...xConsts.slice(-2));
    } else {
      const posHalf = firstQuadrant || fourthQuadrant;
      const negHalf = secondQuadrant || thirdQuadrant;
      const scanLo = domXLo !== null ? domXLo : (posHalf ? -1e-6 : -15);
      const scanHi = domXHi !== null ? domXHi : (negHalf ? 1e-6 : 20);
      const roots = findRootsOnInterval((x) => f1(x) - f2(x), scanLo, scanHi, 5000);

      // Anchor 3-intersection area problems using graphAlts when explicit x-values OR intersection coordinates (x, y) are named!
      const normAltArea = (graphAlts || [])
        .join(' ')
        .replace(/\b(?:negative|trừ)\s+(\d+(?:[.,]\d+)?)/gi, '-$1')
        .replace(/(\d),(\d)/g, '$1.$2')
        .replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');
      const altBetween = normAltArea.match(/between\s+(?:their\s+)?x\s*=\s*([+-]?\d+(?:\.\d+)?)\s+and\s+x\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
      if (altBetween && normAltArea.toLowerCase().includes('third intersection')) {
        const r0 = Number(altBetween[1]);
        const r1 = Number(altBetween[2]);
        const nextRoot = roots.find((r) => r > Math.max(r0, r1) + 1e-3);
        if (nextRoot !== undefined) {
          a = Math.min(r0, r1);
          b = nextRoot;
        }
      }

      // Check explicit verified curve intersection coordinates (px, py) in graphAlts (e.g. (0, 0) & (4.5, -1); (1, 1) & (8, -1))!
      if ((a === null || b === null) && normAltArea) {
        const verifiedXs = [];
        for (const pm of normAltArea.matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[,;]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)) {
          const px = Number(pm[1]);
          const py = Number(pm[2]);
          const v1 = f1(px);
          const v2 = f2(px);
          if (
            Number.isFinite(v1) &&
            Number.isFinite(v2) &&
            Math.abs(v1 - v2) < 0.12 &&
            Math.abs(v1 - py) < 0.2
          ) {
            if (!verifiedXs.some((u) => Math.abs(u - px) < 1e-4)) verifiedXs.push(px);
          }
        }
        if (verifiedXs.length >= 2) {
          verifiedXs.sort((u, v) => u - v);
          a = verifiedXs[0];
          b = verifiedXs[verifiedXs.length - 1];
        }
      }

      if (a === null || b === null) {
        if (lowerTxt.includes('hai giao điểm liên tiếp') && roots.length >= 2) {
          // Pick first consecutive pair (preferring non-negative start if available)
          let idx0 = roots.findIndex((r) => r >= -1e-4);
          if (idx0 === -1 || idx0 + 1 >= roots.length) idx0 = 0;
          a = roots[idx0];
          b = roots[idx0 + 1];
        } else if (xConsts.length === 1 && (posHalf || negHalf)) {
          const x0 = xConsts[0];
          const sideRoots = roots.filter((r) => (posHalf ? r > x0 + 1e-4 : r < x0 - 1e-4));
          if (sideRoots.length >= 1) {
            const pickR = posHalf ? sideRoots[0] : sideRoots[sideRoots.length - 1];
            a = Math.min(x0, pickR);
            b = Math.max(x0, pickR);
          }
        } else if (roots.length === 1 && xConsts.length === 1) {
          a = Math.min(roots[0], xConsts[0]);
          b = Math.max(roots[0], xConsts[0]);
        } else if (roots.length >= 2) {
          // If Oy / x=c is ALSO explicitly given AND one root is on each side, use [x0, nearest root] if bounded with Oy
          if (xConsts.length === 1 && hasOyAxis && roots.some((r) => r > xConsts[0] + 1e-4) && !roots.some((r) => Math.abs(r - xConsts[0]) < 1e-4)) {
            const posR = roots.find((r) => r > xConsts[0] + 1e-4);
            a = xConsts[0];
            b = posR;
          } else {
            a = roots[0];
            b = roots[roots.length - 1];
          }
        }
      }
    }

    if (a === null || b === null || !(b > a)) return null;
    const interiorRoots = findRootsOnInterval((x) => f1(x) - f2(x), a, b, 3000);

    if (isArea) {
      const areaVal = piecewiseSmoothIntegrate((x) => Math.abs(f1(x) - f2(x)), a, b, interiorRoots, 48);
      return buildAreaOrVolumeResult(
        areaVal,
        choices,
        widgetType,
        rawContent,
        [
          `Xác định miền giới hạn x ∈ [${Number(a.toFixed(4))}; ${Number(b.toFixed(4))}]`,
          `Tính S = ∫ |f(x) - g(x)| dx = ${Number(areaVal.toFixed(5))}`
        ],
        customFns,
        'x'
      );
    }

    if (isVolume) {
      const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
      const vol = piecewiseSmoothIntegrate((u) => mult(Math.abs(f1(u) - f2(u)), u), a, b, interiorRoots, 48);
      return buildAreaOrVolumeResult(
        vol,
        choices,
        widgetType,
        rawContent,
        [
          `Độ rộng đáy thiết diện s(x) = |f(x) - g(x)| trên [${Number(a.toFixed(3))}; ${Number(b.toFixed(3))}]`,
          `Tính thể tích khối V = ∫ A(x) dx = ${Number(vol.toFixed(5))}`
        ],
        customFns,
        'x'
      );
    }

    return null;
  }

  function getCrossSectionMultiplier(lowerTxt, rawContent = '') {
    if (lowerTxt.includes('hình chữ nhật')) {
      // Explicit formula height: "chiều cao là/bằng $...$"
      const hMatch = rawContent.match(/chiều cao\s*(?:là|bằng)\s*\$([^$]+)\$/i);
      if (hMatch && !lowerTxt.includes('lần')) {
        try {
          const cfn = compileGeneralMathFn(hMatch[1], ['x', 'y']);
          return (s, u) => s * Math.abs(cfn({ x: u, y: u }));
        } catch (_) {}
      }
      // Ratio height: "chiều cao gấp đôi/ba/k lần cạnh đáy" or "bằng một nửa"
      if (lowerTxt.includes('chiều cao gấp đôi') || lowerTxt.includes('chiều cao bằng 2 lần')) return (s) => 2 * s * s;
      if (lowerTxt.includes('chiều cao gấp ba') || lowerTxt.includes('chiều cao bằng 3 lần')) return (s) => 3 * s * s;
      if (lowerTxt.includes('một nửa') || lowerTxt.includes('nửa cạnh đáy')) return (s) => 0.5 * s * s;
      const kTimes = cleanLatex(rawContent).replace(/\$/g, '').match(/chiều cao\s*(?:gấp|bằng)\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)\s*lần/i);
      if (kTimes) {
        try {
          const k = evalConstantLatex(kTimes[1]);
          if (Number.isFinite(k)) return (s) => k * s * s;
        } catch (_) {}
      }
      const constH = cleanLatex(rawContent).replace(/\$/g, '').match(/chiều cao\s*(?:là|bằng)\s*(\d+(?:\.\d+)?)/i);
      if (constH) {
        const h = Number(constH[1]);
        if (Number.isFinite(h)) return (s) => h * s;
      }
    }
    if (lowerTxt.includes('tam giác đều')) {
      return (s) => (Math.sqrt(3) / 4) * s * s;
    }
    if (lowerTxt.includes('một phần tư hình tròn') || lowerTxt.includes('1/4 hình tròn')) {
      return (s) => (Math.PI / 4) * s * s;
    }
    if (lowerTxt.includes('nửa hình tròn') || lowerTxt.includes('nửa đường tròn') || lowerTxt.includes('bán nguyệt')) {
      if (lowerTxt.includes('bán kính nằm trong') && !lowerTxt.includes('đường kính')) {
        return (s) => (Math.PI / 2) * s * s;
      }
      return (s) => (Math.PI / 8) * s * s;
    }
    if (lowerTxt.includes('cạnh huyền')) {
      return (s) => 0.25 * s * s;
    }
    if (lowerTxt.includes('tam giác vuông')) {
      return (s) => 0.5 * s * s;
    }
    if (lowerTxt.includes('đường chéo')) {
      return (s) => 0.5 * s * s;
    }
    return (s) => s * s;
  }

  function buildAreaOrVolumeResult(numVal, choices, widgetType, rawContent, steps, customFns = {}, preferredDiffVar = null) {
    if (!Number.isFinite(numVal)) return null;

    if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
      const idx = findChoiceIndexByNumber(choices, numVal, 1e-2, customFns, preferredDiffVar);
      if (idx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: idx,
          steps: [...steps, `Đối chiếu giá trị → Chọn đáp án ${String.fromCharCode(65 + idx)}`]
        };
      }
      const noneIdx = choices.findIndex((c) => /không phải các đáp án trên|không có đáp án nào|none of the above/i.test(c.content || c.latex || c.text || ''));
      if (noneIdx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: noneIdx,
          steps: [...steps, `Không có phương án nào khớp giá trị ${Number(numVal.toFixed(4))} → Chọn đáp án ${String.fromCharCode(65 + noneIdx)}`]
        };
      }
    }

    const roundDecimals = detectRoundingDecimals(rawContent);
    if (roundDecimals !== null) {
      const decStr = roundNumberHalfUp(numVal, roundDecimals);
      return {
        ok: true,
        action: 'input',
        latex: decStr,
        plainNumeric: decStr,
        keystrokes: decStr.split(''),
        steps: [...steps, `Làm tròn đến ${roundDecimals} chữ số thập phân: ${decStr}`]
      };
    }

    const sym = numberToExactSymbolic(numVal, true, 3, rawContent);
    if (!sym) return null;
    return {
      ok: true,
      action: 'input',
      latex: sym.latex,
      plainNumeric: sym.plainNumeric,
      keystrokes: sym.keystrokes,
      steps: [...steps, `Kết quả chính xác: ${sym.latex}`]
    };
  }

  /**
   * CH3 Solver: Adjacent Definite Integral Properties & Graphie Signed Areas
   * Supports multiple functions (f, g, h), linear combinations \int_a^b (3f(x) - 2g(x) + 5) dx,
   * reversed bounds \int_b^a f(x) dx = -\int_a^b f(x) dx, equal bounds, and geometric alt-texts!
   */
  function solveAdjacentIntegralProperties(rawContent, graphAlts = [], choices = [], widgetType = 'expression') {
    if (!rawContent) return null;
    const fullText = [rawContent, ...(graphAlts || [])].join('\n');
    if (!fullText.includes('\\int') && !fullText.toLowerCase().includes('diện tích')) return null;

    const edgesByFn = new Map();
    const geomPiecesByFn = new Map();

    const addEdge = (fnName, a, b, val) => {
      if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(val)) return;
      if (!edgesByFn.has(fnName)) edgesByFn.set(fnName, []);
      edgesByFn.get(fnName).push({ u: a, v: b, w: val }, { u: b, v: a, w: -val });
    };

    const addGeomPiece = (fnName, x1, x2, fn) => {
      if (!Number.isFinite(x1) || !Number.isFinite(x2) || Math.abs(x2 - x1) < 1e-9) return;
      const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
      if (!geomPiecesByFn.has(fnName)) geomPiecesByFn.set(fnName, []);
      const list = geomPiecesByFn.get(fnName);
      if (list.some((p) => Math.abs(p.lo - lo) < 1e-6 && Math.abs(p.hi - hi) < 1e-6)) return;
      list.push({ lo, hi, fn });
      addEdge(fnName, lo, hi, numericIntegrate(fn, lo, hi, 32));
    };

    // Helper to decompose a linear integrand like "3f(x) - 2g(x) + 5x - 1" into fnCoeffs + explicitFn
    function decomposeLinearIntegrand(integrandStr, intVar) {
      const parts = splitTopLevelAdditive(integrandStr);
      const fnTerms = []; // { fnName, coeff: number }
      const explicitParts = [];

      for (const p of parts) {
        const cleanedP = cleanLatex(p);
        // Check \frac{a * f(x)}{b} or c * f(x)
        const fracFn = cleanedP.match(/^([+-]?\s*)\\frac\s*\{\s*([^}]*?)\s*([fghFGH])\s*\(\s*[a-zA-Z]\s*\)\s*\}\s*\{([^}]+)\}\s*$/);
        if (fracFn) {
          const sg = fracFn[1].trim() === '-' ? -1 : 1;
          const numC = parseCoeffString(fracFn[2]).toNumber();
          const denC = parseCoeffString(fracFn[4]).toNumber();
          fnTerms.push({ fnName: fracFn[3], coeff: (sg * numC) / denC });
          continue;
        }
        const directFn = cleanedP.match(/^(.*?)([fghFGH])\s*\(\s*[a-zA-Z]\s*\)\s*$/);
        if (directFn) {
          const coeff = parseCoeffString(directFn[1]).toNumber();
          fnTerms.push({ fnName: directFn[2], coeff });
          continue;
        }
        explicitParts.push(cleanedP);
      }

      let explicitFn = null;
      if (explicitParts.length > 0) {
        const joined = explicitParts.map((ep, i) => (i > 0 && !/^[+-]/.test(ep) ? `+${ep}` : ep)).join(' ');
        const compiled = compileGeneralMathFn(joined, [intVar]);
        explicitFn = (x) => compiled({ [intVar]: x });
      }
      return { fnTerms, explicitFn };
    }

    // 1. Parse explicit given integral equations in rawContent AND strip them so only the target integral remains!
    const cleanedFull = cleanLatex(rawContent).replace(/\$/g, ' ');
    let remainingAfterGivens = cleanedFull;
    const givenIntegralRegex =
      /([+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)?\s*\*?\s*)\\int_\{?([+-]?\d+(?:\.\d+)?)\}?\^\{?([+-]?\d+(?:\.\d+)?)\}?\s*(.+?)\s*d([a-zA-Z])\s*=\s*([+-]?(?:\\frac\{[^}]+\}\{[^}]+\}|[0-9.+*/\\pi() -]+?))(?=\s*(?:,|;|v[àa](?=\s)|\.|\\int|Tính|tính|Tìm|tìm|Giá|giá|\[\[☃|$))/g;

    for (const m of cleanedFull.matchAll(givenIntegralRegex)) {
      const rhsRaw = (m[6] || '').trim();
      if (!rhsRaw || rhsRaw.includes('[[☃') || rhsRaw.includes('?')) continue;
      try {
        const outerK = m[1].trim() ? parseCoeffString(m[1]).toNumber() : 1;
        const a = Number(m[2]);
        const b = Number(m[3]);
        const rhsVal = evalConstantLatex(rhsRaw);
        const { fnTerms, explicitFn } = decomposeLinearIntegrand(m[4], m[5]);
        if (fnTerms.length === 1 && Number.isFinite(rhsVal) && Math.abs(outerK * fnTerms[0].coeff) > 1e-12) {
          const extra = explicitFn ? numericIntegrate(explicitFn, a, b, 24) : 0;
          const pureVal = (rhsVal / outerK - extra) / fnTerms[0].coeff;
          addEdge(fnTerms[0].fnName, a, b, pureVal);
          remainingAfterGivens = remainingAfterGivens.replace(m[0], ' ');
        }
      } catch (_) {}
    }

    // 2. Parse Graphie alt-text & Vietnamese/English geometric descriptions!
    const inlineImgAlts = Array.from(String(rawContent || '').matchAll(/!\[([^\]]{10,})\]\([^)]+\)/g)).map((m) => m[1]);
    const seenAltKeys = new Set();
    const mergedAlts = [];
    for (const a of [...(Array.isArray(graphAlts) ? graphAlts : []), ...inlineImgAlts]) {
      const s = String(a || '').trim();
      const key = s.replace(/\s+/g, ' ').toLowerCase();
      if (!key || seenAltKeys.has(key)) continue;
      seenAltKeys.add(key);
      mergedAlts.push(s);
    }
    const rawAltJoined = mergedAlts.length > 0 ? mergedAlts.join('\n') : '';
    const normAlt = rawAltJoined
      .replace(/\bnegative\s+(\d+(?:\.\d+)?)/gi, '-$1')
      .replace(/(^|\s)(?:trừ|âm)\s+(\d+(?:[.,]\d+)?)/gi, '$1-$2')
      .replace(/\bminus\s+(\d+(?:\.\d+)?)/gi, '-$1')
      .replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');

    // Detect graph function name (e.g. "Function g is graphed" or "đồ thị hàm số $h$")
    const graphFnMatch =
      normAlt.match(/\bFunction\s+([fghFGH])\s+is\s+graphed/i) ||
      rawContent.match(/(?:đồ thị hàm số|hàm số)\s*\$([fghFGH])\$/i);
    const graphFnName = graphFnMatch ? graphFnMatch[1] : 'f';

    // 2a. Signed regions above/below x-axis (Vietnamese + English KA Graphie alt!)
    const viArea1 = /từ\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?\s*(?:đến|tới)\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?[^.\n]*?(phía trên|nằm trên|phía dưới|nằm dưới)[^.\n]*?(?:diện tích(?:\s*bằng|\s*là)?|bằng|là)\s*\$([^$]+)\$|từ\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?\s*(?:đến|tới)\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?[^.\n]*?(phía trên|nằm trên|phía dưới|nằm dưới)[^.\n]*?(?:diện tích(?:\s*bằng|\s*là)?|bằng|là)\s*([+-]?[0-9]+(?:[.,][0-9]+)?(?:\s*\\pi)?(?:\s*\/\s*\d+)?)/gi;
    for (const m of fullText.matchAll(viArea1)) {
      try {
        const a = Number((m[1] || m[5]).replace(',', '.'));
        const b = Number((m[2] || m[6]).replace(',', '.'));
        const posWord = (m[3] || m[7]).toLowerCase();
        const areaVal = evalConstantLatex(m[4] || m[8]);
        const signedVal = areaVal < 0 ? areaVal : (posWord.includes('dưới') ? -areaVal : areaVal);
        addEdge(graphFnName, a, b, signedVal);
      } catch (_) {}
    }

    const enArea = /from\s*\$?x\s*=\s*([+-]?\d+(?:\.\d+)?)\$?\s*to\s*\$?x\s*=\s*([+-]?\d+(?:\.\d+)?)\$?[^.\n]*?(above|below)[^.\n]*?area\s*(?:of|is|=)?\s*\$?([+-]?[0-9.\\pi/frac{}]+)\$?/gi;
    for (const m of fullText.matchAll(enArea)) {
      try {
        const a = Number(m[1]), b = Number(m[2]);
        const v = evalConstantLatex(m[4]);
        const signedVal = v < 0 ? v : (m[3].toLowerCase() === 'below' ? -v : v);
        addEdge(graphFnName, a, b, signedVal);
      } catch (_) {}
    }

    // KA English Graphie shaded regions: "The region above/below the x-axis between x-intercepts -7 and -3 has area 8."
    const kaShadedRe = /region\s+(above|below)\s+the\s+x-axis\s+between\s+(?:x-intercepts?\s+)?([+-]?\d+(?:\.\d+)?)\s+and\s+([+-]?\d+(?:\.\d+)?)\s+has\s+area\s+([+-]?\d+(?:\.\d+)?)/gi;
    for (const m of normAlt.matchAll(kaShadedRe)) {
      const a = Number(m[2]), b = Number(m[3]), rawV = Number(m[4]);
      const signedVal = rawV < 0 ? rawV : (m[1].toLowerCase() === 'below' ? -rawV : rawV);
      addEdge(graphFnName, a, b, signedVal);
    }

    // 2b. KA Graphie coordinate sentences (line segments, shifted/unshifted semicircles, and mixed curve + segments!)
    if (normAlt.length > 15 && edgesByFn.size === 0) {
      const sentences = normAlt.split(/\.\s+/).map((s) => s.trim()).filter(Boolean);
      const parsePts = (txt) =>
        Array.from(txt.matchAll(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/g)).map((pm) => ({
          x: Number(pm[1].replace(',', '.')),
          y: Number(pm[2].replace(',', '.'))
        }));

      for (const sent of sentences) {
        const sl = sent.toLowerCase();
        const pts = parsePts(sent);
        if (pts.length < 2) continue;

        const hasSemicircleWord = sl.includes('nửa đường tròn') || sl.includes('nửa hình tròn') || sl.includes('semicircle');
        const isCurveSent = sl.startsWith('the curve') || sl.includes('concave') || (sl.includes('curve') && !sl.includes('segment'));
        const isSegSent =
          !isCurveSent &&
          !hasSemicircleWord &&
          (sl.includes('segment') || sl.includes('set starts'));

        if (isSegSent) {
          for (let i = 0; i < pts.length - 1; i++) {
            const p1 = pts[i], p2 = pts[i + 1];
            if (Math.abs(p2.x - p1.x) > 1e-9) {
              addGeomPiece(graphFnName, p1.x, p2.x, (x) => p1.y + ((p2.y - p1.y) * (x - p1.x)) / (p2.x - p1.x));
            }
          }
        } else if (isCurveSent || sl.includes('curve') || sl.includes('nửa đường tròn') || sl.includes('semicircle')) {
          // Detect semicircular arches with ANY vertical baseline cy: (x1, cy) -> (xm, cy ± R) -> (x2, cy) where R = (x2 - x1)/2!
          for (let i = 0; i + 2 < pts.length; i++) {
            const p0 = pts[i], pm = pts[i + 1], p2 = pts[i + 2];
            if (Math.abs(p0.y - p2.y) < 1e-6 && p2.x > p0.x) {
              const cy = p0.y;
              const r = 0.5 * (p2.x - p0.x);
              const cx = 0.5 * (p0.x + p2.x);
              if (Math.abs(pm.x - cx) < 1e-5 && Math.abs(Math.abs(pm.y - cy) - r) < 1e-5) {
                const sg = pm.y >= cy ? 1 : -1;
                addGeomPiece(graphFnName, p0.x, p2.x, (x) => cy + sg * Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
                i++; // advance past midpoint so p2 can start next arch!
              }
            }
          }
        }
      }
    }

    // Split Vietnamese/English text geometric descriptions into shape clauses when no Graphie alt pieces found yet
    const geomClauses = (normAlt || fullText)
      .split(/\n|;\s*|\.\s+|,\s*(?:và|and)\s+(?=(?:một\s+|a\s+)?(?:nửa|đoạn|cung|semicircle|line))/i)
      .map((c) => c.trim())
      .filter(Boolean);

    if (geomPiecesByFn.size === 0 && edgesByFn.size === 0) {
      for (const clause of geomClauses) {
        // Semicircle descriptions FIRST so semicircle clauses aren't misread as polylines!
        if (/(?:nửa đường tròn|nửa hình tròn|semicircle)/i.test(clause)) {
          const cleanL = clause.replace(/\$/g, '');
          const isBelow = /(?:phía dưới|nằm dưới|dưới trục|below|y\s*<=?\s*0)/i.test(cleanL);
          const sign = isBelow ? -1 : 1;

          const centerRad =
            cleanL.match(/tâm\s*\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)[^.\n]*?bán kính\s*(?:r\s*=\s*|bằng\s*|là\s*)?(\d+(?:[.,]\d+)?)/i) ||
            cleanL.match(/center(?:ed)?\s*(?:at)?\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)[^.\n]*?radius\s*(\d+(?:\.\d+)?)/i);
          if (centerRad) {
            const cx = Number(centerRad[1].replace(',', '.'));
            const cy = Number(centerRad[2].replace(',', '.'));
            const r = Number(centerRad[3].replace(',', '.'));
            addGeomPiece(graphFnName, cx - r, cx + r, (x) => cy + sign * Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
          } else {
            const diamX =
              cleanL.match(/từ\s*x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:đến|tới)\s*x\s*=\s*([+-]?\d+(?:[.,]\d+)?)/i) ||
              cleanL.match(/from\s*x\s*=\s*([+-]?\d+(?:\.\d+)?)\s*to\s*x\s*=\s*([+-]?\d+(?:\.\d+)?)/i) ||
              cleanL.match(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*0\s*\)\s*(?:đến|tới|và|to|and)\s*\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*0\s*\)/i);
            if (diamX) {
              const x1 = Number(diamX[1].replace(',', '.'));
              const x2 = Number(diamX[2].replace(',', '.'));
              const cx = 0.5 * (x1 + x2);
              const r = 0.5 * Math.abs(x2 - x1);
              addGeomPiece(graphFnName, Math.min(x1, x2), Math.max(x1, x2), (x) => sign * Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
            }
          }
          continue;
        }

        // Piecewise-linear vertex paths
        if (/(?:đoạn thẳng|gấp khúc|nối|đi qua các điểm|line segment|connecting)/i.test(clause)) {
          const ptMatches = Array.from(
            clause.replace(/\$/g, '').matchAll(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/g)
          );
          if (ptMatches.length >= 2) {
            const pts = ptMatches.map((pm) => ({
              x: Number(pm[1].replace(',', '.')),
              y: Number(pm[2].replace(',', '.'))
            }));
            for (let i = 0; i < pts.length - 1; i++) {
              const p1 = pts[i], p2 = pts[i + 1];
              if (Math.abs(p2.x - p1.x) > 1e-9) {
                addGeomPiece(graphFnName, p1.x, p2.x, (x) => p1.y + ((p2.y - p1.y) * (x - p1.x)) / (p2.x - p1.x));
              }
            }
          }
        }
      }
    }

    function queryIntegral(fnName, start, end) {
      if (Math.abs(end - start) < 1e-12) return 0;
      const fallbackKey = edgesByFn.size === 1 ? Array.from(edgesByFn.keys())[0] : (geomPiecesByFn.size === 1 ? Array.from(geomPiecesByFn.keys())[0] : 'f');
      const fnEdges = edgesByFn.get(fnName) || edgesByFn.get(fallbackKey) || [];
      if (fnEdges.length > 0) {
        const visited = new Map([[start, 0]]);
        const queue = [start];
        while (queue.length > 0) {
          const cur = queue.shift();
          const acc = visited.get(cur);
          if (Math.abs(cur - end) < 1e-9) return acc;
          for (const e of fnEdges) {
            if (Math.abs(e.u - cur) < 1e-9) {
              const already = Array.from(visited.keys()).some((k) => Math.abs(k - e.v) < 1e-9);
              if (!already) {
                visited.set(e.v, acc + e.w);
                queue.push(e.v);
              }
            }
          }
        }
      }

      const pieces = geomPiecesByFn.get(fnName) || geomPiecesByFn.get(fallbackKey) || [];
      if (pieces.length > 0) {
        const sign = end >= start ? 1 : -1;
        const lo = Math.min(start, end);
        const hi = Math.max(start, end);
        let covered = 0;
        let sum = 0;
        for (const pc of pieces) {
          const segLo = Math.max(lo, pc.lo);
          const segHi = Math.min(hi, pc.hi);
          if (segHi > segLo + 1e-9) {
            sum += numericIntegrate(pc.fn, segLo, segHi, 32);
            covered += segHi - segLo;
          }
        }
        if (Math.abs(covered - (hi - lo)) < 1e-6) return sign * sum;
      }

      return NaN;
    }

    if (edgesByFn.size === 0 && geomPiecesByFn.size === 0) return null;

    // 3. Locate the target expression in remainingAfterGivens (after stripping all given integral equations!)
    if (!remainingAfterGivens.includes('\\int')) return null;
    // Split into clauses by sentence period or `**` or newline (since cleanLatex collapses \n to space!)
    const candidateLines = remainingAfterGivens
      .split(/(?:\n+|\.\s+(?=\s*(?:\\int|Tìm|Tính|Đưa|\*\*))|\*\*)/)
      .map((l) => l.trim())
      .filter((l) => l.includes('\\int'));
    let chosenLine =
      candidateLines.find((l) => l.includes('[[☃') || l.includes('=')) ||
      candidateLines[candidateLines.length - 1] ||
      remainingAfterGivens;

    const firstIntIdx = chosenLine.indexOf('\\int');
    const beforeInt = chosenLine.slice(0, firstIntIdx);
    const frontMultMatch = beforeInt.match(/([+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)\s*\*?\s*|[+-]\s*)$/);
    const prefixStart = frontMultMatch ? firstIntIdx - frontMultMatch[0].length : firstIntIdx;
    let targetExpr = chosenLine.slice(prefixStart);
    const eqPos = targetExpr.indexOf('=');
    if (eqPos !== -1) targetExpr = targetExpr.slice(0, eqPos).trim();
    targetExpr = targetExpr
      .replace(/\[\[☃[^\]]*\]\]/g, '')
      .replace(/\*\*/g, '')
      .replace(/\s+(?:là|bằng|đưa ra)(?=$|[\s:.,?!]).*$/i, '')
      .replace(/[\s?.!,;:]+$/, '')
      .trim();

    // Parse all integral terms in targetExpr so we can merge adjacent intervals (e.g. \int_{-7}^{-5} f + \int_{-5}^0 f = \int_{-7}^0 f) BEFORE evaluating!
    const parsedInts = [];
    let scanWork = targetExpr;
    let scanGuard = 0;
    while (scanWork.includes('\\int') && scanGuard++ < 12) {
      const intPos = scanWork.indexOf('\\int');
      let cur = intPos + 4;
      const skipSp = () => { while (cur < scanWork.length && scanWork[cur] === ' ') cur++; };
      let loStr = null, hiStr = null;
      for (let k = 0; k < 2; k++) {
        skipSp();
        if (scanWork[cur] === '_' || scanWork[cur] === '^') {
          const kind = scanWork[cur++];
          skipSp();
          if (scanWork[cur] === '{') {
            const grp = findBalancedGroup(scanWork, cur, '{', '}');
            if (!grp) return null;
            if (kind === '_') loStr = grp.content.trim();
            else hiStr = grp.content.trim();
            cur = grp.endIdx;
          } else {
            const m = scanWork.slice(cur).match(/^[+-]?[a-zA-Z0-9.]+/);
            if (!m) return null;
            if (kind === '_') loStr = m[0];
            else hiStr = m[0];
            cur += m[0].length;
          }
        }
      }
      if (loStr === null || hiStr === null) return null;
      let depth = 0, diffStart = -1, diffEnd = -1, intVar = null;
      for (let j = cur; j < scanWork.length; j++) {
        const ch = scanWork[j];
        if ('({['.includes(ch)) depth++;
        else if (')}]'.includes(ch)) depth = Math.max(0, depth - 1);
        if (depth === 0 && ch === 'd' && /[a-zA-Z]/.test(scanWork[j + 1] || '') && !/[a-zA-Z]/.test(scanWork[j - 1] || '') && !/[a-zA-Z]/.test(scanWork[j + 2] || '')) {
          diffStart = j;
          intVar = scanWork[j + 1];
          diffEnd = j + 2;
          break;
        }
      }
      if (diffEnd === -1 || !intVar) return null;
      const a = evalConstantLatex(loStr);
      const b = evalConstantLatex(hiStr);
      const innerStr = scanWork.slice(cur, diffStart).replace(/[\s*]+$/, '').trim();
      const idxTok = parsedInts.length;
      parsedInts.push({ a, b, innerStr, intVar, decomp: decomposeLinearIntegrand(innerStr, intVar) });
      scanWork = `${scanWork.slice(0, intPos)}__INT${idxTok}__${scanWork.slice(diffEnd)}`;
    }

    if (parsedInts.length === 0) return null;

    // Fast path: if expression is a pure linear combination of single-function integrals (e.g. \int_{-7}^{-5} f + \int_{-5}^0 f),
    // merge adjacent/chained bounds per function first!
    let exprWork = scanWork;
    let directMergedTotal = NaN;
    if (
      parsedInts.length >= 2 &&
      parsedInts.every((pi) => pi.decomp.fnTerms.length === 1 && !pi.decomp.explicitFn) &&
      /^(?:\s*[+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)?\s*\*?\s*__INT\d+__\s*)+$/.test(scanWork)
    ) {
      const segsByFn = new Map();
      const termRe = /([+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)?\s*\*?\s*)__INT(\d+)__/g;
      for (const tm of scanWork.matchAll(termRe)) {
        const kOuter = tm[1].trim() ? parseCoeffString(tm[1]).toNumber() : 1;
        const pi = parsedInts[Number(tm[2])];
        const ft = pi.decomp.fnTerms[0];
        const c = kOuter * ft.coeff;
        if (!segsByFn.has(ft.fnName)) segsByFn.set(ft.fnName, []);
        segsByFn.get(ft.fnName).push({ a: pi.a, b: pi.b, c });
      }
      let sumAll = 0;
      let allOk = true;
      for (const [fnName, segs] of segsByFn.entries()) {
        // Iteratively merge pairs with matching |c| and shared endpoint!
        const pool = segs.map((s) => ({ ...s }));
        let mergedAny = true;
        while (mergedAny) {
          mergedAny = false;
          for (let i = 0; i < pool.length && !mergedAny; i++) {
            for (let j = i + 1; j < pool.length && !mergedAny; j++) {
              const s1 = pool[i], s2 = pool[j];
              if (Math.abs(s1.c - s2.c) < 1e-9) {
                if (Math.abs(s1.b - s2.a) < 1e-9) {
                  pool[i] = { a: s1.a, b: s2.b, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                } else if (Math.abs(s2.b - s1.a) < 1e-9) {
                  pool[i] = { a: s2.a, b: s1.b, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                }
              } else if (Math.abs(s1.c + s2.c) < 1e-9) {
                // c*\int_a^m - c*\int_b^m = c*\int_a^b, or c*\int_m^b - c*\int_m^a = c*\int_a^b
                if (Math.abs(s1.b - s2.b) < 1e-9) {
                  pool[i] = { a: s1.a, b: s2.a, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                } else if (Math.abs(s1.a - s2.a) < 1e-9) {
                  pool[i] = { a: s2.b, b: s1.b, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                }
              }
            }
          }
        }
        for (const s of pool) {
          const qv = queryIntegral(fnName, s.a, s.b);
          if (!Number.isFinite(qv)) { allOk = false; break; }
          sumAll += s.c * qv;
        }
        if (!allOk) break;
      }
      if (allOk) directMergedTotal = sumAll;
    }

    let total = directMergedTotal;
    if (!Number.isFinite(total)) {
      for (let i = 0; i < parsedInts.length; i++) {
        const pi = parsedInts[i];
        let intVal = 0;
        for (const ft of pi.decomp.fnTerms) {
          const qv = queryIntegral(ft.fnName, pi.a, pi.b);
          if (!Number.isFinite(qv)) return null;
          intVal += ft.coeff * qv;
        }
        if (pi.decomp.explicitFn) {
          const ev = numericIntegrate(pi.decomp.explicitFn, pi.a, pi.b, 32);
          if (!Number.isFinite(ev)) return null;
          intVal += ev;
        }
        const safeIntVal = Math.abs(intVal) < 1e-11 ? '0' : intVal.toFixed(12);
        exprWork = exprWork.replace(`__INT${i}__`, `(${safeIntVal})`);
      }
      try {
        total = compileGeneralMathFn(exprWork, [])({});
      } catch (_) {
        return null;
      }
    }
    if (!Number.isFinite(total)) return null;

    if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
      const idx = findChoiceIndexByNumber(choices, total, 1e-3);
      if (idx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: idx,
          steps: [
            `Áp dụng tính chất tuyến tính, đổi cận và cộng đoạn tích phân`,
            `Giá trị tích phân = ${Number(total.toFixed(4))} → Chọn đáp án ${String.fromCharCode(65 + idx)}`
          ]
        };
      }
    }

    const sym = numberToExactSymbolic(total, true, 3, fullText);
    if (!sym) return null;
    return {
      ok: true,
      action: 'input',
      latex: sym.latex,
      plainNumeric: sym.plainNumeric,
      keystrokes: sym.keystrokes,
      steps: [
        `Áp dụng tính chất tuyến tính, đổi cận (∫_b^a = -∫_a^b) và cộng đoạn tích phân`,
        `Kết quả tích phân = ${sym.latex}`
      ]
    };
  }

  // =========================================================================
  // 6. Chapter 4 Complete Probability Engine
  // =========================================================================

  /**
   * Recursively unwraps Perseus color & text wrappers like `\blue{\text{$6$}}`, `\red{\text{bìa màu đỏ}}`,
   * `\greenD{7}`, `\textbf{...}` into clean plain text so Vietnamese prose parsers never choke on color macros!
   */
  function stripLatexColorAndText(str) {
    let s = String(str || '');
    const macroRe = /\\(?:blue|red|green|purple|pink|gold|maroon|orange|teal|gray|grey|black|white|cyan|magenta|brown|blueD|redD|greenD|purpleD|pinkD|goldD|maroonD|orangeD|tealD|grayD|textbf|textit|textrm|text|mathrm|mathbf)\s*\{/g;
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      macroRe.lastIndex = 0;
      let out = '';
      let lastIdx = 0;
      let m;
      while ((m = macroRe.exec(s)) !== null) {
        const braceStart = m.index + m[0].length - 1;
        let depth = 0;
        let endIdx = -1;
        for (let i = braceStart; i < s.length; i++) {
          if (s[i] === '{' && s[i - 1] !== '\\') depth++;
          else if (s[i] === '}' && s[i - 1] !== '\\') {
            depth--;
            if (depth === 0) { endIdx = i; break; }
          }
        }
        if (endIdx !== -1) {
          out += s.slice(lastIdx, m.index) + s.slice(braceStart + 1, endIdx);
          lastIdx = endIdx + 1;
          macroRe.lastIndex = lastIdx;
          changed = true;
        }
      }
      if (!changed) break;
      out += s.slice(lastIdx);
      s = out;
    }
    return s.replace(/\^\s*\{\s*\}/g, '').replace(/\$/g, '').replace(/[{}]/g, '');
  }

  /**
   * Extracts raw markdown table cell rows from both standard `| a | b |` tables AND
   * Perseus pipeless-edge `a | b` tables (including leading-empty ` | Col1 | Col2` rows and
   * trailing-pipe `- | :-: |:-: |:-: |` separators!), safely ignoring `|` inside `$...$` math spans!
   */
  function extractMarkdownTableRows(markdown, { keepSep = false } = {}) {
    if (!markdown || !markdown.includes('|')) return [];
    const splitPipeOutsideMath = (line) => {
      let s = line.trim();
      const startsPipe = s.startsWith('|');
      const endsPipe = s.endsWith('|');
      // CRITICAL: ONLY strip leading `|` when the line ALSO ends with `|`!
      // A line like " | Đàn ông | Phụ nữ | Trẻ em | Tổng" has an EMPTY cell 0 before the first `|`!
      if (startsPipe && endsPipe) {
        s = s.slice(1, -1);
      } else if (!startsPipe && endsPipe) {
        s = s.slice(0, -1);
      }
      const cells = [];
      let cur = '';
      let inMath = false;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === '$' && s[i - 1] !== '\\') {
          inMath = !inMath;
          cur += ch;
        } else if (ch === '|' && !inMath) {
          cells.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    };
    const isSepCells = (cells) => {
      const trimmed = cells.length > 2 && cells[cells.length - 1] === '' ? cells.slice(0, -1) : cells;
      return trimmed.length >= 2 && trimmed.every((c) => /^:?-+:?$/.test(c));
    };
    const rawLines = String(markdown).split('\n').map((l) => l.trim());
    const blocks = [];
    let curBlock = [];
    for (const line of rawLines) {
      if (!line) {
        if (curBlock.length > 0) { blocks.push(curBlock); curBlock = []; }
        continue;
      }
      const hasOuterPipes = line.startsWith('|') && line.endsWith('|');
      const cells = splitPipeOutsideMath(line);
      if (cells.length >= 2 && (hasOuterPipes || isSepCells(cells) || !/^P\s*\(/.test(line))) {
        curBlock.push({ cells, isSep: isSepCells(cells), hasOuterPipes });
      } else {
        if (curBlock.length > 0) { blocks.push(curBlock); curBlock = []; }
      }
    }
    if (curBlock.length > 0) blocks.push(curBlock);

    const validBlock =
      blocks.find((b) => b.length >= 2 && (b.some((r) => r.isSep) || b.every((r) => r.hasOuterPipes))) || null;
    if (!validBlock) return [];
    return (keepSep ? validBlock : validBlock.filter((r) => !r.isSep)).map((r) => r.cells);
  }

  /**
   * Parse Markdown two-way contingency tables (`| ... | ... |` or `... | ...`), automatically handling
   * tables both WITH and WITHOUT "Tổng" / "TỔNG" / "Cộng" / "Total" summary rows & columns!
   */
  function parseTwoWayTable(markdown) {
    const rawRows = extractMarkdownTableRows(markdown, { keepSep: false });
    if (rawRows.length < 3) return null;

    const cleanCell = (c) =>
      String(c || '')
        .replace(/\^\s*\\text\s*\{\s*\}/g, '')
        .replace(/\$/g, '')
        .replace(/\*\*/g, '')
        .replace(/[{}]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const isTotalLabel = (lbl) => /^(?:tổng(?:\s*cộng|\s*số)?|cộng|total)$/.test(lbl.trim().toLowerCase());

    const headerCells = rawRows[0].map(cleanCell);

    const colHeaders = [];
    const activeColIndices = [];
    for (let c = 1; c < headerCells.length; c++) {
      if (headerCells[c] && !isTotalLabel(headerCells[c])) {
        colHeaders.push(headerCells[c]);
        activeColIndices.push(c);
      }
    }
    if (colHeaders.length < 2) return null;

    const rowHeaders = [];
    const cells = [];
    for (let r = 1; r < rawRows.length; r++) {
      const rCells = rawRows[r].map(cleanCell);
      if (rCells.length < activeColIndices.length + 1) continue;
      const rLabel = rCells[0];
      if (!rLabel || isTotalLabel(rLabel)) continue;
      const rowVals = [];
      let valid = true;
      for (const ci of activeColIndices) {
        const rawN = rCells[ci].replace(/,/g, '.').replace(/\s+/g, '');
        const num = rawN === '' ? NaN : Number(rawN);
        if (!Number.isFinite(num)) { valid = false; break; }
        rowVals.push(num);
      }
      if (valid) {
        rowHeaders.push(rLabel);
        cells.push(rowVals);
      }
    }
    if (rowHeaders.length < 2) return null;

    const rowSums = cells.map((row) => row.reduce((a, b) => a + b, 0));
    const colSums = colHeaders.map((_, c) => cells.reduce((s, row) => s + row[c], 0));
    const grandTotal = rowSums.reduce((a, b) => a + b, 0);
    if (grandTotal <= 0) return null;

    return { rowHeaders, colHeaders, cells, rowSums, colSums, grandTotal };
  }

  function normalizeViPhrase(s) {
    return String(s || '')
      .replace(/\\text\s*\{([^}]*)\}/g, '$1')
      .replace(/\$/g, '')
      .replace(/\*\*/g, '')
      .replace(/[."“”'?!:;()]/g, ' ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Match a Vietnamese phrase against table rowHeaders / colHeaders (longest header match wins
   * so "không thích bóng đá" beats "thích bóng đá" and "không nuôi thú cưng" beats "có nuôi thú cưng"!).
   */
  function matchTableDimension(table, phrase) {
    const normPhrase = normalizeViPhrase(phrase);
    if (!normPhrase) return null;

    const candidates = [];
    table.rowHeaders.forEach((h, idx) => candidates.push({ axis: 'row', idx, norm: normalizeViPhrase(h), raw: h }));
    table.colHeaders.forEach((h, idx) => candidates.push({ axis: 'col', idx, norm: normalizeViPhrase(h), raw: h }));

    // 1. Direct substring match of full normalized header (longest first!)
    const direct = candidates
      .filter((c) => c.norm.length > 0 && normPhrase.includes(c.norm))
      .sort((a, b) => b.norm.length - a.norm.length);
    if (direct.length > 0) {
      // Guard against positive header matching inside "không <header>"
      for (const d of direct) {
        if (!d.norm.includes('không') && normPhrase.includes(`không ${d.norm}`)) continue;
        return d;
      }
    }

    // 2. Strip leading action/auxiliary words ("đi ", "có ", "bị ", "học ") from headers and retry
    const stripped = candidates
      .map((c) => ({
        ...c,
        shortNorm: c.norm.replace(/^(?:đi|có|là|học|môn|loại)\s+/, '').trim()
      }))
      .filter((c) => c.shortNorm.length >= 2 && normPhrase.includes(c.shortNorm))
      .sort((a, b) => b.shortNorm.length - a.shortNorm.length);

    for (const st of stripped) {
      if (!st.norm.includes('không') && normPhrase.includes(`không ${st.shortNorm}`)) continue;
      return st;
    }

    return null;
  }

  /**
   * Sub-solver 4.1: Compound Event Interpretation (`interpret-probabilities-compound-events`)
   * Supports BOTH Formula -> Verbal Vietnamese choice AND Verbal prompt -> Symbolic choice!
   */
  function solveCompoundEventInterpretation(rawContent, choices) {
    if (!Array.isArray(choices) || choices.length < 2) return null;

    // Normalize helper that strips markdown bold/italic (*, **) as well as quotes/punctuation
    const normStrip = (s) => normalizeViPhrase(String(s || '').replace(/\*/g, ''));

    // 1. Extract event definitions:
    //    (a) Markdown symbol table: | $B_1$ | Lượt quay đầu tiên rơi vào ô phá sản |
    //    (b) Prose: "Gọi $A$ là biến cố <desc> và $B$ là biến cố <desc>"
    const eventMap = new Map(); // canonical base sym (e.g. 'A', 'B_1') -> { sym, full, core, negFull?, negCore? }
    const stripGenericSubj = (desc) =>
      desc
        .replace(/^(?:một\s+)?(?:học sinh|sinh viên|người|thành viên|khách hàng|bệnh nhân|sản phẩm|vận động viên|công nhân|trẻ em)(?:\s+được\s+chọn|\s+đó)?\s*(?:là\s+)?/, '')
        .trim();

    const tableRows = extractMarkdownTableRows(rawContent, { keepSep: false });

    for (const cells of tableRows) {
      if (cells.length < 2) continue;
      const symCell = cleanLatex(cells[0].replace(/\$/g, '').replace(/\*/g, '')).trim();
      const descCell = normStrip(cells[1]);
      if (!descCell) continue;

      const compTableM =
        symCell.match(/^([A-Z](?:_\{?\d+\}?)?)\s*(?:\^\s*\{?\s*[cC]\s*\}?|')$/) ||
        symCell.match(/^([A-Z])\s*\^\s*\{?\s*[cC]\s*\}?\s*_\{?(\d+)\}?$/);
      const overTableM = symCell.match(/^\\(?:overline|bar)\s*\{\s*([A-Z](?:_\{?\d+\}?)?)\s*\}$/);
      const baseTableM = symCell.match(/^([A-Z](?:_\{?\d+\}?)?)$/);
      if (compTableM || overTableM) {
        const baseSym = (
          compTableM
            ? compTableM[2] !== undefined
              ? `${compTableM[1]}_${compTableM[2]}`
              : compTableM[1]
            : overTableM[1]
        ).replace(/[{}]/g, '');
        const prev = eventMap.get(baseSym) || { sym: baseSym, full: '', core: '' };
        prev.negFull = descCell;
        prev.negCore = stripGenericSubj(descCell) || descCell;
        eventMap.set(baseSym, prev);
      } else if (baseTableM) {
        const baseSym = baseTableM[1].replace(/[{}]/g, '');
        const prev = eventMap.get(baseSym) || { sym: baseSym };
        prev.full = descCell;
        prev.core = stripGenericSubj(descCell) || descCell;
        eventMap.set(baseSym, prev);
      }
    }

    const defClean = rawContent.replace(/\*\*/g, '');
    const defRegex = /(?:Gọi|và|,)\s*\$([A-Z](?:_\{?\d+\}?)?)\$(?:\s*là\s*(?:biến\s*cố\s*)?)([^.\n]+?)(?=(?:\s*,\s*|\s+và\s+)\$[A-Z](?:_\{?\d+\}?)?\$\s*là\s*(?:biến\s*cố\s*)?|[.\n]|$)/gi;
    for (const m of defClean.matchAll(defRegex)) {
      const sym = m[1].replace(/[{}]/g, '').trim();
      const rawDesc = normStrip(m[2]);
      const core = stripGenericSubj(rawDesc);
      eventMap.set(sym, { ...(eventMap.get(sym) || {}), sym, full: rawDesc, core: core || rawDesc });
    }
    if (eventMap.size < 2) return null;

    // Parse symbolic expression like P(A \cap B), P(S_1^C \cap S_2^C), P(B_2 \mid B_1^C), P(\overline{A} \mid B), or P(S_1^C)
    function parseSymbolicProbExpr(str, { pickLast = false } = {}) {
      const cleanedStr = cleanLatex(String(str || '').replace(/\$/g, ' ').replace(/\\complement/g, 'C'));
      const allMatches = Array.from(cleanedStr.matchAll(/P\s*\(\s*([^)]+?)\s*\)/g));
      if (allMatches.length === 0) return null;

      const parseAtom = (atomStr) => {
        const a = atomStr.trim();
        const overM = a.match(/^\\(?:overline|bar)\s*\{\s*([A-Z](?:_\{?\d+\}?)?)\s*\}$/);
        if (overM) return { sym: overM[1].replace(/[{}]/g, ''), neg: true };
        const compM = a.match(/^([A-Z](?:_\{?\d+\}?)?)\s*(?:\^\s*\{\s*(?:\\text\s*\{\s*[cC]\s*\}|[cC])\s*\}|\^\s*[cC]|')$/);
        if (compM) return { sym: compM[1].replace(/[{}]/g, ''), neg: true };
        const compRevM = a.match(/^([A-Z])\s*\^\s*\{\s*(?:\\text\s*\{\s*[cC]\s*\}|[cC])\s*\}?\s*_\{?(\d+)\}?$/) ||
          a.match(/^([A-Z])\s*\^\s*[cC]\s*_\{?(\d+)\}?$/);
        if (compRevM) return { sym: `${compRevM[1]}_${compRevM[2]}`, neg: true };
        const plainM = a.match(/^([A-Z](?:_\{?\d+\}?)?)$/);
        if (plainM) return { sym: plainM[1].replace(/[{}]/g, ''), neg: false };
        return null;
      };

      const parsedList = [];
      for (const m of allMatches) {
        const inner = m[1].trim();
        let op = null;
        let parts = null;
        if (/\\mid|\|/.test(inner)) {
          op = 'GIVEN';
          parts = inner.split(/\\mid|\|/);
        } else if (/\\cap\b|\u2229|\\text\s*\{\s*và\s*\}|\bvà\b/i.test(inner)) {
          op = 'AND';
          parts = inner.split(/\\cap\b|\u2229|\\text\s*\{\s*và\s*\}|\bvà\b/i);
        } else if (/\\cup\b|\u222a|\\text\s*\{\s*hoặc\s*\}|\bhoặc\b/i.test(inner)) {
          op = 'OR';
          parts = inner.split(/\\cup\b|\u222a|\\text\s*\{\s*hoặc\s*\}|\bhoặc\b/i);
        }
        if (op && parts && parts.length === 2) {
          const first = parseAtom(parts[0]);
          const second = parseAtom(parts[1]);
          if (first && second) parsedList.push({ op, first, second });
        } else {
          const single = parseAtom(inner);
          if (single) parsedList.push({ op: 'SINGLE', first: single, second: null });
        }
      }
      if (parsedList.length === 0) return null;
      return pickLast ? parsedList[parsedList.length - 1] : parsedList[0];
    }

    // Parse verbal Vietnamese description into { op, first: {sym, neg}, second: {sym, neg} }
    function parseVerbalProbDesc(text) {
      const norm = normStrip(text)
        .replace(/^xác suất\s+(?:của\s+)?(?:biến cố\s+)?/i, '')
        .replace(/^["'“”]+|["'“”]+$/g, '')
        .trim();
      const allEvents = Array.from(eventMap.values());

      const parseClauseAtom = (clause) => {
        // 1. Check explicit negative descriptions from table FIRST (longest first so "không phải là lá bích" beats "là lá bích"!)
        const negCandidates = allEvents
          .filter((ev) => ev.negCore && ev.negCore.length >= 4)
          .sort((a, b) => b.negCore.length - a.negCore.length);
        for (const ev of negCandidates) {
          if (clause.includes(ev.negCore)) return { sym: ev.sym, neg: true };
        }
        // 2. Check positive descriptions
        const posCandidates = allEvents
          .filter((ev) => ev.core && ev.core.length >= 2)
          .sort((a, b) => b.core.length - a.core.length);
        for (const ev of posCandidates) {
          const idx = clause.indexOf(ev.core);
          if (idx !== -1) {
            const before = clause.slice(Math.max(0, idx - 22), idx);
            const neg = /(?:^|\s)không(?=\s|$)/.test(before);
            return { sym: ev.sym, neg };
          }
        }
        // 3. Token-overlap fallback (handles slight pronoun/word variations like "anh ấy không thực hiện thành công cú ném thứ nhất"!)
        const clauseNeg = /(?:^|\s)không(?:\s+phải)?(?=\s|$)/.test(clause);
        const ord1 = /(?:thứ nhất|đầu tiên|lần đầu|lần 1)/.test(clause);
        const ord2 = /(?:thứ hai|lần hai|lần 2)/.test(clause);
        let bestEv = null;
        let bestScore = 0;
        for (const ev of allEvents) {
          const refText = (clauseNeg && ev.negCore) ? ev.negCore : (ev.core || '');
          const evOrd1 = /(?:thứ nhất|đầu tiên|lần đầu|lần 1)/.test(refText) || ev.sym.endsWith('_1');
          const evOrd2 = /(?:thứ hai|lần hai|lần 2)/.test(refText) || ev.sym.endsWith('_2');
          if ((ord1 && !evOrd1) || (ord2 && !evOrd2)) continue;
          const words = refText.split(/\s+/).filter((w) => w.length >= 2 && w !== 'không' && w !== 'phải');
          if (words.length === 0) continue;
          const hits = words.filter((w) => clause.includes(w)).length;
          const ratio = hits / words.length;
          if (ratio >= 0.55 && hits > bestScore) {
            bestScore = hits;
            bestEv = ev;
          }
        }
        if (bestEv) return { sym: bestEv.sym, neg: clauseNeg };
        return null;
      };

      // Conditional: "<main>, biết rằng / với điều kiện <cond>" or "biết rằng <cond>, xác suất <main>"
      const condTerms = ['biết rằng', 'với điều kiện là', 'với điều kiện', 'nếu biết rằng', 'nếu biết', 'khi biết'];
      for (const ct of condTerms) {
        const pos = norm.indexOf(ct);
        if (pos !== -1) {
          if (pos < 8) {
            const rest = norm.slice(pos + ct.length);
            const xsPos = rest.indexOf('xác suất');
            if (xsPos !== -1) {
              const condAtom = parseClauseAtom(rest.slice(0, xsPos));
              const mainAtom = parseClauseAtom(rest.slice(xsPos + 8));
              if (mainAtom && condAtom) return { op: 'GIVEN', first: mainAtom, second: condAtom };
            }
          } else {
            const mainAtom = parseClauseAtom(norm.slice(0, pos));
            const condAtom = parseClauseAtom(norm.slice(pos + ct.length));
            if (mainAtom && condAtom) return { op: 'GIVEN', first: mainAtom, second: condAtom };
          }
        }
      }

      if (/(?:^|\s)hoặc(?=\s|$)/.test(norm)) {
        const sp = norm.split(/(?:^|\s)hoặc(?=\s|$)/);
        if (sp.length >= 2) {
          const a1 = parseClauseAtom(sp[0]);
          const a2 = parseClauseAtom(sp.slice(1).join(' hoặc '));
          if (a1 && a2) return { op: 'OR', first: a1, second: a2 };
        }
      }

      if (/(?:^|\s)và(?=\s|$)/.test(norm)) {
        const sp = norm.split(/(?:^|\s)và(?=\s|$)/);
        if (sp.length >= 2) {
          const a1 = parseClauseAtom(sp[0]);
          const a2 = parseClauseAtom(sp.slice(1).join(' và '));
          if (a1 && a2) return { op: 'AND', first: a1, second: a2 };
        }
      }

      // Condensed pair expressions for X_1 & X_2 tables:
      if (allEvents.length === 2) {
        const e1 = allEvents.find((e) => e.sym.endsWith('_1')) || allEvents[0];
        const e2 = allEvents.find((e) => e.sym.endsWith('_2')) || allEvents[1];
        // "Không có lá bài nào là lá bích" / "Không một lượt quay nào rơi vào ô phá sản" -> E_1^C ∩ E_2^C!
        if (/(?:không|chẳng)\s+(?:có\s+|một\s+)?(?:[a-zà-ỹ]+\s+){1,4}nào(?=\s|$)/.test(norm)) {
          return { op: 'AND', first: { sym: e1.sym, neg: true }, second: { sym: e2.sym, neg: true } };
        }
        // "Ít nhất một ..." -> E_1 ∪ E_2
        if (/ít nhất\s+(?:một|1)(?=\s|$)/.test(norm)) {
          return { op: 'OR', first: { sym: e1.sym, neg: false }, second: { sym: e2.sym, neg: false } };
        }
        // "Cả hai lá bài đều là lá bích" / "Cả 2 cú ném đều không..."
        if (/cả\s*(?:hai|2)(?=\s|$)/.test(norm)) {
          const isNegBoth = /(?:^|\s)không(?:\s+phải)?(?=\s|$)/.test(norm);
          return { op: 'AND', first: { sym: e1.sym, neg: isNegBoth }, second: { sym: e2.sym, neg: isNegBoth } };
        }
      }

      // Single-event verbal description (e.g. for P(S_1^C) or P(B_1))
      const singleAtom = parseClauseAtom(norm);
      if (singleAtom) return { op: 'SINGLE', first: singleAtom, second: null };

      return null;
    }

    function astEquals(a, b) {
      if (!a || !b || a.op !== b.op) return false;
      const eqAtom = (x, y) => x && y && x.sym === y.sym && x.neg === y.neg;
      if (a.op === 'SINGLE') return eqAtom(a.first, b.first);
      if (eqAtom(a.first, b.first) && eqAtom(a.second, b.second)) return true;
      if ((a.op === 'AND' || a.op === 'OR') && eqAtom(a.first, b.second) && eqAtom(a.second, b.first)) {
        return true;
      }
      return false;
    }

    // Direction 1: Prompt asks to interpret a target symbolic $P(...)$, choices are verbal Vietnamese!
    // CRITICAL: Extract target P(...) from the QUESTION sentence (e.g. "Trong trường hợp này, P(S_2 | S_1^C) có thể được diễn giải..."),
    // NOT the first P(...) on the earlier multiplication rule line!
    const lowPrompt = rawContent.toLowerCase();
    const askMarkers = ['trong trường hợp này', 'diễn giải', 'biểu thị điều gì', 'có ý nghĩa gì'];
    let targetSlice = rawContent;
    for (const mk of askMarkers) {
      const idx = lowPrompt.lastIndexOf(mk);
      if (idx !== -1) {
        const lineStart = rawContent.lastIndexOf('\n', idx);
        const candSlice = rawContent.slice(lineStart !== -1 ? lineStart : Math.max(0, idx - 60));
        if (/P\s*\(/.test(candSlice)) {
          targetSlice = candSlice;
          break;
        }
      }
    }
    const promptSym =
      parseSymbolicProbExpr(targetSlice, { pickLast: true }) ||
      parseSymbolicProbExpr(rawContent, { pickLast: true });
    if (promptSym) {
      const idx = choices.findIndex((ch) =>
        astEquals(promptSym, parseVerbalProbDesc(ch.content || ch.latex || ch.text || ''))
      );
      if (idx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: idx,
          steps: [
            `Phân tích biểu thức xác suất: phép toán ${promptSym.op === 'GIVEN' ? 'điều kiện (với điều kiện / biết rằng)' : promptSym.op === 'AND' ? 'giao (cả hai / và)' : promptSym.op === 'OR' ? 'hợp (hoặc)' : 'đơn'}`,
            `Đối chiếu biến cố và phần bù → Chọn đáp án ${String.fromCharCode(65 + idx)}`
          ]
        };
      }
    }

    // Direction 2: Prompt asks verbal meaning ("biểu diễn xác suất ..."), choices are symbolic $P(...)$
    const qPos = rawContent.toLowerCase().lastIndexOf('xác suất');
    if (qPos !== -1) {
      const promptVerbal = parseVerbalProbDesc(rawContent.slice(qPos));
      if (promptVerbal) {
        const idx = choices.findIndex((ch) =>
          astEquals(promptVerbal, parseSymbolicProbExpr(ch.content || ch.latex || ch.text || ''))
        );
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [
              `Chuyển phát biểu lời văn sang kí hiệu xác suất (chú ý thứ tự P(kết luận | điều kiện))`,
              `Chọn đáp án ${String.fromCharCode(65 + idx)}`
            ]
          };
        }
      }
    }

    return null;
  }

  /**
   * Universal independence radio-choice selector (supports BOTH single-select AND multipleSelect!).
   */
  function selectIndependenceChoices(choices, isIndep, multipleSelect = false) {
    if (!Array.isArray(choices) || choices.length === 0) return [];
    const matched = [];
    choices.forEach((ch, idx) => {
      const raw = String(ch.content || ch.latex || ch.text || '');
      const cleanRaw = cleanLatex(raw);
      const textOnly = raw.replace(/\$[^$]*\$/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();

      // Check symbolic independence identities (e.g. P(A|B)=P(A), P(B|A)=P(B), P(A∩B)=P(A)·P(B), vs \neq)
      const hasNeq = /\\neq|\u2260|!=/.test(cleanRaw);
      const hasIndepFormula =
        !hasNeq &&
        (/P\s*\(\s*[AB]\s*(?:\\mid|\|)\s*[AB]\s*\)\s*=\s*P\s*\(\s*[AB]\s*\)/.test(cleanRaw) ||
          /P\s*\(\s*[AB]\s*(?:\\cap|\u2229)\s*[AB]\s*\)\s*=\s*P\s*\(\s*[AB]\s*\)\s*\*?\s*P\s*\(\s*[AB]\s*\)/.test(cleanRaw));

      const mentionsDep =
        hasNeq ||
        textOnly.startsWith('không') ||
        textOnly.startsWith('sai') ||
        textOnly.startsWith('phụ thuộc') ||
        textOnly.includes('không độc lập') ||
        textOnly.includes('không phải') ||
        textOnly.includes('phụ thuộc');
      const mentionsIndep =
        !mentionsDep &&
        (hasIndepFormula ||
          textOnly.startsWith('có') ||
          textOnly.startsWith('đúng') ||
          textOnly.startsWith('độc lập') ||
          textOnly.includes('độc lập'));

      if (isIndep ? mentionsIndep : mentionsDep) matched.push(idx);
    });
    if (!multipleSelect && matched.length > 1) return [matched[0]];
    return matched;
  }

  function selectIndependenceChoice(choices, isIndep) {
    const arr = selectIndependenceChoices(choices, isIndep, false);
    return arr.length > 0 ? arr[0] : -1;
  }

  function buildTwoDicePredicate(desc, sides1 = 6, sides2 = 6, dieColors = null) {
    const d = normalizeViPhrase(desc);

    // Helper: parse single-die face predicate with buildDiePredicate FIRST so "mặt lớn hơn 3" / "mặt chẵn"
    // NEVER gets hijacked by bare /\b(\d+)\b/!
    const parseSingleSub = (sub) => {
      const pDie = buildDiePredicate(sub);
      if (pDie) return pDie;
      const mFace = sub.match(/(?:mặt|số|bằng|là)\s*(\d+)/) || sub.match(/\b(\d+)\b/);
      if (mFace) {
        const k = Number(mFace[1]);
        return (v) => v === k;
      }
      return null;
    };

    // Named-sides die condition (e.g. "con xúc xắc sáu mặt cho mặt chẵn" vs "con xúc xắc bốn mặt cho mặt lẻ")
    const dieSidesM = d.match(/(?:xúc xắc|súc sắc)\s+(hai mươi|mười hai|mười|tám|sáu|năm|bốn|\d+)\s*mặt/);
    if (dieSidesM && sides1 !== sides2) {
      const targetSides = viWordToSmallInt(dieSidesM[1]);
      const sub = d.slice(dieSidesM.index + dieSidesM[0].length);
      const pSingle = parseSingleSub(sub);
      if (pSingle) {
        if (targetSides === sides1) return ([d1]) => pSingle(d1);
        if (targetSides === sides2) return ([, d2]) => pSingle(d2);
      }
    }

    // Named-color die condition (e.g. "con xúc xắc màu đỏ cho mặt lẻ" vs "con xúc xắc màu xanh cho mặt lớn hơn 2")
    if (Array.isArray(dieColors) && dieColors.length === 2 && dieColors[0] !== dieColors[1]) {
      for (let ci = 0; ci < 2; ci++) {
        const cName = dieColors[ci];
        const cPos = d.indexOf(cName);
        if (cPos !== -1) {
          const sub = d.slice(cPos + cName.length);
          const pSingle = parseSingleSub(sub);
          if (pSingle) {
            return ci === 0 ? ([d1]) => pSingle(d1) : ([, d2]) => pSingle(d2);
          }
        }
      }
    }

    // Die 1 specific condition
    if (/(?:xúc xắc|con|lần)\s*(?:thứ nhất|đầu tiên|1|một)/.test(d)) {
      const sub = d.replace(/^.*?(?:thứ nhất|đầu tiên|1|một)/, '');
      const p1 = parseSingleSub(sub);
      if (p1) return ([d1]) => p1(d1);
    }
    // Die 2 specific condition
    if (/(?:xúc xắc|con|lần)\s*(?:thứ hai|2|hai)/.test(d)) {
      const sub = d.replace(/^.*?(?:thứ hai|2|hai)/, '');
      const p2 = parseSingleSub(sub);
      if (p2) return ([, d2]) => p2(d2);
    }
    // Same number / doubles ("cùng một số", "cùng mặt", "giống nhau")
    if (/(?:cùng một số|cùng số|cùng mặt|giống nhau|bằng nhau)/.test(d)) {
      return ([d1, d2]) => d1 === d2;
    }
    if (/(?:khác nhau|khác số|khác mặt)/.test(d)) {
      return ([d1, d2]) => d1 !== d2;
    }
    // Both dice satisfy a single-die predicate ("cả hai con xúc xắc đều cho mặt chẵn" / "cả hai đều lớn hơn 3")
    if (/cả\s*(?:hai|2)/.test(d)) {
      const sub = d.replace(/^.*?cả\s*(?:hai|2)/, '');
      const pBoth = parseSingleSub(sub);
      if (pBoth) return ([d1, d2]) => pBoth(d1) && pBoth(d2);
    }
    // Product conditions ("tích hai con xúc xắc là số chẵn / lẻ / bằng k")
    if (/\btích\b/.test(d)) {
      if (/\bchẵn\b/.test(d)) return ([d1, d2]) => (d1 * d2) % 2 === 0;
      if (/\blẻ\b/.test(d)) return ([d1, d2]) => (d1 * d2) % 2 === 1;
      const eqM = d.match(/(?:bằng|là)\s*(\d+)/) || d.match(/\b(\d+)\b/);
      if (eqM) { const k = Number(eqM[1]); return ([d1, d2]) => d1 * d2 === k; }
    }
    // Absolute difference conditions ("hiệu ... bằng k")
    if (/\bhiệu\b/.test(d)) {
      const eqM = d.match(/(?:bằng|là)\s*(\d+)/) || d.match(/\b(\d+)\b/);
      if (eqM) { const k = Number(eqM[1]); return ([d1, d2]) => Math.abs(d1 - d2) === k; }
    }
    // Sum conditions ("tổng ... bằng 8", "tổng lớn hơn 7", "tổng là số chẵn", "tổng là số nguyên tố")
    if (d.includes('tổng')) {
      if (/\bchẵn\b/.test(d)) return ([d1, d2]) => (d1 + d2) % 2 === 0;
      if (/\blẻ\b/.test(d)) return ([d1, d2]) => (d1 + d2) % 2 === 1;
      if (d.includes('nguyên tố')) {
        const primes = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]);
        return ([d1, d2]) => primes.has(d1 + d2);
      }
      const divM = d.match(/(?:chia hết cho|bội của)\s*(\d+)/);
      if (divM) { const k = Number(divM[1]); return ([d1, d2]) => (d1 + d2) % k === 0; }
      const geM = d.match(/(?:lớn hơn hoặc bằng|ít nhất|từ)\s*(\d+)/);
      if (geM) { const k = Number(geM[1]); return ([d1, d2]) => d1 + d2 >= k; }
      const leM = d.match(/(?:nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|tối đa|không vượt quá)\s*(\d+)/);
      if (leM) { const k = Number(leM[1]); return ([d1, d2]) => d1 + d2 <= k; }
      const gtM = d.match(/lớn hơn\s*(\d+)/);
      if (gtM) { const k = Number(gtM[1]); return ([d1, d2]) => d1 + d2 > k; }
      const ltM = d.match(/(?:nhỏ hơn|bé hơn)\s*(\d+)/);
      if (ltM) { const k = Number(ltM[1]); return ([d1, d2]) => d1 + d2 < k; }
      const eqM = d.match(/(?:bằng|là)\s*(\d+)/) || d.match(/\b(\d+)\b/);
      if (eqM) { const k = Number(eqM[1]); return ([d1, d2]) => d1 + d2 === k; }
    }
    // At least one die shows face k (or even/odd)
    const atLeastOne = d.match(/ít nhất một.*?(?:mặt|số)\s*(\d+)/);
    if (atLeastOne) {
      const k = Number(atLeastOne[1]);
      return ([d1, d2]) => d1 === k || d2 === k;
    }
    if (/ít nhất một/.test(d)) {
      const sub = d.replace(/^.*?ít nhất một/, '');
      const pOne = parseSingleSub(sub);
      if (pOne) return ([d1, d2]) => pOne(d1) || pOne(d2);
    }
    return null;
  }

  function buildStandard52Deck() {
    const suits = ['cơ', 'rô', 'chuồn', 'bích'];
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const cards = [];
    for (const s of suits) {
      const color = s === 'cơ' || s === 'rô' ? 'đỏ' : 'đen';
      for (const r of ranks) {
        const isFace = ['J', 'Q', 'K'].includes(r);
        const numVal = /^\d+$/.test(r) ? Number(r) : null;
        cards.push({ suit: s, rank: r, color, isFace, numVal });
      }
    }
    return cards;
  }

  /**
   * Parses an enumerated small hand of cards like "$9$ cơ, $5$ bích, $6$ cơ, $2$ bích, $4$ cơ, $7$ cơ".
   */
  function parseCustomCardHand(text) {
    const cleanTxt = String(text || '').replace(/\$/g, ' ');
    const cards = [];
    const cardRe = /(?:^|[\s,:;])(10|[2-9]|át|bồi|đầm|già|[AJQK])\s*(cơ|rô|bích|tép|chuồn|nhép)(?=$|[\s.,;:!?])/gi;
    for (const m of cleanTxt.matchAll(cardRe)) {
      const tok = m[1].toUpperCase();
      const rank = tok === 'ÁT' ? 'A' : tok === 'BỒI' ? 'J' : tok === 'ĐẦM' ? 'Q' : tok === 'GIÀ' ? 'K' : tok;
      const rawSuit = m[2].toLowerCase();
      const suit = rawSuit === 'tép' || rawSuit === 'nhép' ? 'chuồn' : rawSuit;
      const color = suit === 'cơ' || suit === 'rô' ? 'đỏ' : 'đen';
      const isFace = ['J', 'Q', 'K'].includes(rank);
      const numVal = /^\d+$/.test(rank) ? Number(rank) : null;
      cards.push({ suit, rank, color, isFace, numVal });
    }
    return cards;
  }

  function buildCardPredicate(desc) {
    const d = normalizeViPhrase(desc);
    const negated = d.includes('không phải');
    const wrap = (fn) => (negated ? (c) => !fn(c) : fn);

    if (/(?:^|\s)(?:lá\s+)?cơ(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'cơ');
    if (/(?:^|\s)(?:lá\s+)?rô(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'rô');
    if (/(?:^|\s)(?:lá\s+)?bích(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'bích');
    if (/(?:^|\s)(?:lá\s+)?(?:chuồn|nhép|tép)(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'chuồn');
    if (d.includes('màu đỏ') || /(?:^|\s)lá\s+đỏ(?=\s|$|[.,;:])/.test(d) || d.endsWith(' đỏ')) return wrap((c) => c.color === 'đỏ');
    if (d.includes('màu đen') || /(?:^|\s)lá\s+đen(?=\s|$|[.,;:])/.test(d) || d.endsWith(' đen')) return wrap((c) => c.color === 'đen');
    if (d.includes('hình người') || d.includes('lá hình') || d.includes('j, q, k') || d.includes('j q k')) {
      return wrap((c) => c.isFace);
    }
    if (d.includes('lá số')) return wrap((c) => c.numVal !== null);
    if (d.includes('số chẵn')) return wrap((c) => c.numVal !== null && c.numVal % 2 === 0);
    if (d.includes('số lẻ')) return wrap((c) => c.numVal !== null && c.numVal % 2 === 1);
    const rankMatch = d.match(/lá\s*(?:bài\s+)?(10|[2-9]|át|bồi|đầm|già|[ajqk])(?=\s|$|[.,;:])/i);
    if (rankMatch) {
      const tok = rankMatch[1].toUpperCase();
      const rk = tok === 'ÁT' ? 'A' : tok === 'BỒI' ? 'J' : tok === 'ĐẦM' ? 'Q' : tok === 'GIÀ' ? 'K' : tok;
      return wrap((c) => c.rank === rk);
    }
    return null;
  }

  function buildDiePredicate(desc) {
    const d = normalizeViPhrase(desc);
    // Range "từ a đến b"
    const rangeM = d.match(/từ\s*(\d+)\s*đến\s*(\d+)/);
    if (rangeM) {
      const lo = Number(rangeM[1]), hi = Number(rangeM[2]);
      return (x) => x >= lo && x <= hi;
    }
    // Explicit disjunction of faces: "mặt 1 hoặc mặt 3", "1, 2 hoặc 3"
    if (/\bhoặc\b/.test(d)) {
      const listedNums = Array.from(d.matchAll(/\b(\d+)\b/g)).map((m) => Number(m[1]));
      if (listedNums.length >= 2) {
        const set = new Set(listedNums);
        return (x) => set.has(x);
      }
    }
    // Negated specific face: "không phải mặt 6", "khác 3"
    const neqM = d.match(/(?:không phải|khác)\s*(?:mặt|số)?\s*(\d+)/);
    if (neqM) {
      const k = Number(neqM[1]);
      return (x) => x !== k;
    }
    // Parity: handles "mặt chẵn", "số chẵn", "ra chẵn", "là chẵn", "chẵn" (and "lẻ")!
    if (/(?:^|\s)(?:mặt\s+|số\s+|là\s+|ra\s+|cho\s+)?chẵn(?=\s|$|[.,;?!])/.test(d)) return (x) => x % 2 === 0;
    if (/(?:^|\s)(?:mặt\s+|số\s+|là\s+|ra\s+|cho\s+)?lẻ(?=\s|$|[.,;?!])/.test(d)) return (x) => x % 2 === 1;
    // Prime & composite for arbitrary-sided dice (4, 6, 8, 10, 12, 20)
    const primeSet = new Set([2, 3, 5, 7, 11, 13, 17, 19]);
    if (d.includes('nguyên tố')) return (x) => primeSet.has(x);
    if (d.includes('hợp số')) return (x) => x >= 4 && !primeSet.has(x);
    const divM = d.match(/(?:chia hết cho|bội của)\s*(\d+)/);
    if (divM) { const k = Number(divM[1]); return (x) => x % k === 0; }
    const facM = d.match(/ước của\s*(\d+)/);
    if (facM) { const k = Number(facM[1]); return (x) => k % x === 0; }
    const geM = d.match(/(?:lớn hơn hoặc bằng|ít nhất|không nhỏ hơn|từ)\s*(\d+)/);
    if (geM) { const k = Number(geM[1]); return (x) => x >= k; }
    const leM = d.match(/(?:nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|tối đa|không vượt quá|không lớn hơn)\s*(\d+)/);
    if (leM) { const k = Number(leM[1]); return (x) => x <= k; }
    const gtM = d.match(/lớn hơn\s*(\d+)/);
    if (gtM) { const k = Number(gtM[1]); return (x) => x > k; }
    const ltM = d.match(/(?:nhỏ hơn|bé hơn)\s*(\d+)/);
    if (ltM) { const k = Number(ltM[1]); return (x) => x < k; }
    const eqM = d.match(/(?:bằng|cho\s+mặt|ra\s+mặt|là\s+mặt|là\s+số|mặt|số)\s*(\d+)/);
    if (eqM) { const k = Number(eqM[1]); return (x) => x === k; }
    return null;
  }

  /**
   * Unified Vietnamese with/without-replacement detector.
   * Properly distinguishes "không đặt trả lại" / "không bỏ lại" / "không đặt lại tờ giấy" (without replacement)
   * from "đặt trả lại" / "đặt lại" / "hoàn lại" (with replacement)!
   */
  function detectReplacementPolicy(text) {
    const low = String(text || '').toLowerCase();
    const explicitNoReplace =
      /không\s+(?:đặt|bỏ|trả|hoàn|cho|để|cất)(?:\s+(?:trả|vào|lại|tờ giấy|lá thăm|lá bài|viên bi|quả bóng|chiếc kẹo|học sinh|cái tên|chiếc tất)){0,4}\s+lại/.test(low) ||
      /không\s+(?:hoàn|trả|đặt|bỏ)\s+lại/.test(low) ||
      /mà\s+không\s+(?:đặt|bỏ|trả|hoàn|cho)/.test(low) ||
      /(?:phải\s+)?giữ\s+(?:lại\s+)?(?:lá thăm|tờ giấy|lá bài|viên bi|quả bóng|chiếc kẹo)/.test(low);
    const explicitWithReplace =
      !explicitNoReplace &&
      (/(?:đặt|bỏ|trả|hoàn|cho|để|cất)\s*(?:trả\s+)?(?:tờ giấy\s+|lá thăm\s+|lá bài\s+|viên bi\s+|quả bóng\s+|chiếc kẹo\s+|nó\s+|chúng\s+)?lại/.test(low) ||
        /có\s+hoàn\s+lại/.test(low));
    return { explicitNoReplace, explicitWithReplace };
  }

  /**
   * Extract the actual probability question sentence (strictly avoiding table headers & intro prose!).
   */
  function extractProbQuestionSlice(cleanText) {
    const s = String(cleanText || '');
    const low = s.toLowerCase();
    // Strip trailing rounding/formatting instructions when searching for the question anchor
    const roundCut = low.search(/(?:làm tròn|viết kết quả|nhập câu trả lời|câu trả lời dưới dạng)/);
    const searchable = roundCut > 20 ? low.slice(0, roundCut) : low;

    const markers = [
      'hãy tính xác suất',
      'hãy tìm xác suất',
      'tính xác suất',
      'tìm xác suất',
      'xác suất để',
      'xác suất mà',
      'xác suất chọn',
      'xác suất rút',
      'xác suất lấy',
      'xác suất cả',
      'xác suất hai',
      'xác suất một',
      'xác suất của',
      'hãy tính $p(',
      'hãy tìm $p(',
      'tính $p(',
      'tìm $p(',
      'hãy tính p(',
      'hãy tìm p(',
      'tính p(',
      'tìm p('
    ];
    let bestIdx = -1;
    for (const mk of markers) {
      const idx = searchable.lastIndexOf(mk);
      if (idx > bestIdx) bestIdx = idx;
    }
    if (bestIdx !== -1) return low.slice(bestIdx);

    const lastXs = searchable.lastIndexOf('xác suất');
    if (lastXs !== -1) return low.slice(lastXs);

    return low;
  }

  /**
   * Parse explicit verbal P(\text{...}) = <val> assignments (including \begin{align} blocks with \\ or \\\\).
   */
  function parseVerbalPAssignments(rawContent) {
    const unwrapped = String(rawContent || '')
      .replace(/\\begin\{align\*?\}|\\end\{align\*?\}/g, '\n')
      .replace(/\\{2,}/g, '\n')
      .replace(/&/g, ' ')
      .replace(/\\text\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\left\(|\\right\)/g, (m) => (m.includes('(') ? '(' : ')'))
      .replace(/\$/g, ' ');

    const entries = [];
    const lines = unwrapped.split(/\n+/);
    for (const rawLine of lines) {
      const cleaned = cleanLatex(rawLine);
      for (const m of cleaned.matchAll(/P\s*\(\s*([^()=|]+?)\s*\)\s*=\s*(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+(?:\.\d+)?)\s*(%)?)/g)) {
        const label = normalizeViPhrase(m[1]);
        if (!label || /^[a-z]$/.test(label)) continue; // single-letter P(A) handled by extractSymbolicProbAssignments
        let frac = null;
        if (m[2] && m[3]) {
          frac = new Frac(BigInt(m[2]), BigInt(m[3]));
        } else if (m[4] !== undefined) {
          frac = Frac.fromNumberString(m[4]);
          if (m[5] === '%') frac = frac.div(new Frac(100n, 1n));
        }
        if (frac && !frac.isNegative() && frac.toNumber() <= 1) {
          const isJoint =
            /(?:^|\s)và(?=\s|$)/.test(label) ||
            /\\cap|\u2229/.test(m[1]) ||
            /(?:^|\s)(?:cả|vừa)(?=\s|$)/.test(label);
          entries.push({ label, frac, isJoint });
        }
      }
    }
    return entries;
  }

  function viWordToSmallInt(w) {
    const map = {
      'không': 0, 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'tư': 4,
      'năm': 5, 'sáu': 6, 'bảy': 7, 'tám': 8, 'chín': 9, 'mười': 10,
      'mười một': 11, 'mười hai': 12, 'hai mươi': 20
    };
    const norm = String(w || '').toLowerCase().trim();
    if (norm in map) return map[norm];
    if (/^\d+$/.test(norm)) return Number(norm);
    return undefined;
  }

  function buildCoinSampleSpace(numCoins) {
    let space = [[]];
    for (let i = 0; i < numCoins; i++) {
      const next = [];
      for (const cur of space) {
        next.push([...cur, 'N'], [...cur, 'S']);
      }
      space = next;
    }
    return space;
  }

  function buildCoinPredicate(desc) {
    const d = normalizeViPhrase(desc);
    const targetSide = d.includes('sấp') && !d.includes('ngửa') ? 'S' : 'N';

    if (/(?:thứ nhất|đầu tiên|lần đầu|lượt đầu|đồng 1|lần 1|lượt 1)/.test(d)) return (o) => o[0] === targetSide;
    if (/(?:thứ hai|lần hai|lượt hai|đồng 2|lần 2|lượt 2)/.test(d)) return (o) => o[1] === targetSide;
    if (/(?:thứ ba|lần ba|lượt ba|đồng 3|lần 3|lượt 3)/.test(d)) return (o) => o[2] === targetSide;
    if (/(?:thứ tư|thứ bốn|lần bốn|lượt bốn|đồng 4|lần 4|lượt 4)/.test(d)) return (o) => o[3] === targetSide;
    if (/(?:cùng mặt|cùng kết quả|giống nhau)/.test(d)) return (o) => o.every((x) => x === o[0]);
    if (/(?:khác mặt|khác kết quả|khác nhau)/.test(d)) return (o) => new Set(o).size > 1;
    if (/(?:cả hai|cả ba|tất cả)\s*(?:đồng xu\s*)?(?:đều\s*)?(?:xuất hiện\s*)?(?:mặt\s*)?(?:ngửa|sấp)/.test(d)) {
      return (o) => o.every((x) => x === targetSide);
    }

    const exactM = d.match(/đúng\s*(một|hai|ba|không|\d+)/);
    if (exactM) {
      const k = viWordToSmallInt(exactM[1]);
      if (k !== undefined) return (o) => o.filter((x) => x === targetSide).length === k;
    }
    const atLeastM = d.match(/ít nhất\s*(một|hai|ba|\d+)/);
    if (atLeastM) {
      const k = viWordToSmallInt(atLeastM[1]);
      if (k !== undefined) return (o) => o.filter((x) => x === targetSide).length >= k;
    }
    const atMostM = d.match(/(?:nhiều nhất|tối đa)\s*(một|hai|ba|\d+)/);
    if (atMostM) {
      const k = viWordToSmallInt(atMostM[1]);
      if (k !== undefined) return (o) => o.filter((x) => x === targetSide).length <= k;
    }
    return null;
  }

  /**
   * Parse explicit symbolic probability assignments like $P(A)=0{,}4$, $P(A \cap B)=\frac{1}{6}$, $P(A \mid B)=0{,}3$.
   */
  function extractSymbolicProbAssignments(rawContent) {
    const map = {};
    const blocks = Array.from(String(rawContent).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of blocks) {
      const cleaned = cleanLatex(blk);
      for (const m of cleaned.matchAll(/P\s*\(\s*([^)]+?)\s*\)\s*=\s*([+-]?(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+(?:\.\d+)?)\s*(%)?))/g)) {
        const exprKey = m[1].replace(/\s+/g, '');
        let fracVal = null;
        if (m[3] && m[4]) {
          fracVal = new Frac(BigInt(m[3]), BigInt(m[4]));
        } else if (m[5] !== undefined) {
          fracVal = Frac.fromNumberString(m[5]);
          if (m[6] === '%') fracVal = fracVal.div(new Frac(100n, 1n));
        }
        if (!fracVal) continue;
        if (/^[A-Z]$/.test(exprKey)) map[`P(${exprKey})`] = fracVal;
        else if (/^([A-Z])\\cap([A-Z])$/.test(exprKey)) {
          const [, u, v] = exprKey.match(/^([A-Z])\\cap([A-Z])$/);
          map[`P(${u}&${v})`] = fracVal;
          map[`P(${v}&${u})`] = fracVal;
        } else if (/^([A-Z])\\cup([A-Z])$/.test(exprKey)) {
          const [, u, v] = exprKey.match(/^([A-Z])\\cup([A-Z])$/);
          map[`P(${u}|U|${v})`] = fracVal;
          map[`P(${v}|U|${u})`] = fracVal;
        } else if (/^([A-Z])(?:\\mid|\|)([A-Z])$/.test(exprKey)) {
          const [, u, v] = exprKey.match(/^([A-Z])(?:\\mid|\|)([A-Z])$/);
          map[`P(${u}|${v})`] = fracVal;
        }
      }
    }
    return map;
  }

  /**
   * Extract probability numbers (as exact Frac) from a clean segment, ignoring integer count labels like "vòng 1", "lớp 12".
   */
  function extractProbFracsFromText(text) {
    const cleaned = cleanLatex(text).replace(/\$/g, ' ');
    const out = [];
    for (const m of cleaned.matchAll(/(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+(?:\.\d+)?)\s*(%)?)/g)) {
      if (m[1] && m[2]) {
        const f = new Frac(BigInt(m[1]), BigInt(m[2]));
        if (!f.isNegative() && f.toNumber() <= 1) out.push(f);
      } else if (m[3] !== undefined) {
        const rawStr = m[3];
        if (m[4] === '%') {
          const f = Frac.fromNumberString(rawStr).div(new Frac(100n, 1n));
          if (f.toNumber() <= 1) out.push(f);
        } else if (rawStr.includes('.')) {
          const f = Frac.fromNumberString(rawStr);
          if (f.toNumber() > 0 && f.toNumber() < 1) out.push(f);
        }
      }
    }
    return out;
  }

  /**
   * Format an exact probability Frac according to requested rounding or clean decimal/fraction convention.
   */
  function formatProbabilityOutput(frac, roundDec, preferDecimalIfTerminating = false) {
    if (roundDec !== null && roundDec !== undefined) {
      const s = roundFracHalfUp(frac, roundDec);
      return { latex: s, plainNumeric: s, keystrokes: s.split('') };
    }
    if (preferDecimalIfTerminating) {
      const s = frac.toTerminatingDecimalOrFraction(4);
      if (!s.includes('/')) {
        return { latex: s, plainNumeric: s, keystrokes: s.split('') };
      }
    }
    const plain = frac.toPlainFraction();
    return { latex: plain, plainNumeric: plain, keystrokes: fracToKeystrokes(frac) };
  }

  /**
   * Sub-solver 4.2: Multi-widget (3-box / 4-box + single/multi radio) & Single-question Independence (`identifying-dependent-and-independent-events`)
   */
  function solveIndependenceQuestion(rawContent, choices, slug, inputCount, table, multipleSelect = false) {
    const clean = stripLatexColorAndText(rawContent.replace(/\*\*/g, ''));
    const lower = clean.toLowerCase();
    const isIndepQuestion =
      slug === 'identifying-dependent-and-independent-events' ||
      lower.includes('độc lập') ||
      lower.includes('phụ thuộc') ||
      (inputCount >= 3 && lower.includes('biến cố')) ||
      (Array.isArray(choices) && choices.some((c) => /độc lập|phụ thuộc/i.test(c.content || c.text || '')));
    if (!isIndepQuestion) return null;

    // Extract event A and B descriptions:
    // Supports "Gọi A là biến cố ..., B là biến cố ...", "- A: ...", AND inline "Xác suất <descA>, P(A), bằng bao nhiêu?"!
    const evAMatch =
      clean.match(/Gọi\s*A\s*là biến cố\s*([^.\n]+?)(?=(?:\s*,\s*(?:và\s+)?|\s+và\s+)B\s*là biến cố|[.\n]|$)/i) ||
      clean.match(/(?:^|\n)\s*[-•*]?\s*A\s*[:=]\s*([^\n]+)/) ||
      clean.match(/Xác suất\s+([^,\n?]+?)\s*,\s*P\s*\(\s*A\s*\)\s*,/i);
    const evBMatch =
      clean.match(/B\s*là biến cố\s*([^.\n]+)/i) ||
      clean.match(/(?:^|\n)\s*[-•*]?\s*B\s*[:=]\s*([^\n]+)/) ||
      clean.match(/Xác suất\s+([^,\n?]+?)\s*,\s*P\s*\(\s*B\s*\)\s*,/i);

    // Helper: parse prose inclusion-exclusion counts (N total, nA, nB, nAB) from setup text before "Gọi A" / widgets!
    // Handles:
    //  - "300 học sinh lớp 12. Trong đó, 120 bạn có A, 100 bạn có B. Trong số những bạn có B, 40 bạn có A và B." (Note #1!)
    //  - "200 học sinh, 80 tham gia A, 50 tham gia B và 20 tham gia cả hai / cả 2"
    //  - "80 bạn chỉ có A, 60 bạn chỉ có B, 40 bạn có cả hai" (exclusive-only wording!)
    //  - "N=300, nA=120, nB=100, 120 bạn không có cả hai" (neither complement!)
    //  - "Trong số những bạn có B, 40% cũng có A" (conditional %!)
    const parseProseVennCounts = () => {
      const setupEnd = Math.min(
        ...[
          clean.search(/Gọi\s*[A-Z]\s*là biến cố/i),
          clean.search(/Dựa vào thông tin/i),
          clean.search(/Xác suất/i),
          clean.search(/P\s*\(\s*[A-Z]\s*\)\s*=/),
          clean.search(/\[\[☃/)
        ].filter((i) => i > 0),
        clean.length
      );
      const setupRaw = clean.slice(0, setupEnd);
      // Mask grade/class/year labels like "lớp 11", "khối 12", "năm 2024" so they are NEVER parsed as population counts!
      const setupSafe = setupRaw.replace(/\b(?:lớp|khối|năm|thứ|tầng|nhóm|học kỳ)\s*\d+/gi, ' ');
      const totalM =
        setupSafe.match(/^\s*(\d+)\s*(?:học sinh|sinh viên|người|bạn|khách|thành viên|công nhân)/i) ||
        setupSafe.match(/(?:có|gồm|khảo sát|trong số|tổng cộng)\s*(\d+)/i);
      if (!totalM) return null;
      const N = Number(totalM[1]);
      if (!Number.isFinite(N) || N < 3) return null;

      const rest = setupSafe.slice(totalM.index + totalM[0].length);
      // Split sentences first so "Trong số những bạn có ..., 40 bạn có A và B." stays intact as ONE subset sentence!
      const rawSentences = rest
        .split(/(?:[.!?\n]+|;+)/)
        .map((s) => s.trim())
        .filter(Boolean);

      const singleCounts = [];
      let nBoth = null;
      let nNeither = null;
      let condPctBoth = null;
      let hasExclusiveOnly = false;

      const isSubsetSentence = (s) => /^(?:trong số\s*(?:những|các|\d+)|ngoài ra\s*,?\s*trong số)/i.test(s);

      for (const sent of rawSentences) {
        if (isSubsetSentence(sent)) {
          const commaPos = sent.indexOf(',');
          const afterPart = commaPos !== -1 ? sent.slice(commaPos + 1) : sent.replace(/^trong số\s*(?:những|các|\d+)/i, '');
          const condPart = commaPos !== -1 ? sent.slice(0, commaPos) : '';
          const pctM = afterPart.match(/(\d+(?:[.,]\d+)?)\s*%/);
          if (pctM) {
            condPctBoth = { pct: Number(pctM[1].replace(',', '.')) / 100, condText: normalizeViPhrase(condPart) };
            continue;
          }
          const clForNum = afterPart.replace(/cả\s*\$?2\$?\b/gi, 'cả hai');
          const numM = clForNum.match(/(\d+)/);
          if (numM) {
            const val = Number(numM[1]);
            if (Number.isFinite(val) && val >= 0 && val <= N) {
              if (/không\s+(?:có|tham gia|thích|biết)/i.test(afterPart) && !/cả\s*(?:hai|2)|và/i.test(afterPart)) {
                condPctBoth = { complementCount: val, condText: normalizeViPhrase(condPart) };
              } else {
                nBoth = val;
              }
              continue;
            }
          }
        }

        // Split sentence into count clauses WITHOUT splitting on attribute-joining " và " (only split on " và " if followed by a count!)
        const clauses = sent
          .split(/(?:,|(?:\s+ngoài ra\s+)|(?:\s+trong đó\s+)|(?:\s+và\s+(?=(?:có\s+|khoảng\s+)?\d)))/i)
          .map((c) => c.trim())
          .filter(Boolean);

        for (const cl of clauses) {
          const clLow = cl.toLowerCase();
          const clForNum = cl.replace(/cả\s*\$?2\$?\b/gi, 'cả hai');
          const pctM = clForNum.match(/(\d+(?:[.,]\d+)?)\s*%/);
          const numM = !pctM ? clForNum.match(/(\d+)/) : null;
          let val = null;
          if (pctM) {
            val = Math.round((Number(pctM[1].replace(',', '.')) / 100) * N);
          } else if (numM) {
            val = Number(numM[1]);
          }
          if (val === null || !Number.isFinite(val) || val < 0 || val > N) continue;

          const isNeitherClause = /không\s+(?:có|tham gia|thích|chơi|dùng|học|thuộc)?\s*(?:cả\s*hai|nào|môn nào|đội nào|gì)/.test(clLow);
          const isBothClause =
            !isNeitherClause &&
            (/cả\s*(?:hai|2)\b/.test(clLow) ||
              /vừa\s+.+\s+vừa/.test(clLow) ||
              /\bcả\b.+\bvà\b/.test(clLow) ||
              /\bcũng\b/.test(clLow) ||
              (singleCounts.length >= 2 && /\bvà\b/.test(clLow) && val <= Math.min(singleCounts[0].val, singleCounts[1].val)));

          if (isNeitherClause) {
            nNeither = val;
          } else if (isBothClause) {
            nBoth = val;
          } else {
            if (/\bchỉ\b/.test(clLow)) hasExclusiveOnly = true;
            singleCounts.push({ val, text: normalizeViPhrase(cl) });
          }
        }
      }

      if (singleCounts.length < 2) return null;

      if (nBoth === null && condPctBoth) {
        const stopCond = new Set(['trong', 'số', 'những', 'các', 'bạn', 'học', 'sinh', 'người', 'có', 'là', 'ít', 'nhất', 'một']);
        const condW = condPctBoth.condText.split(/\s+/).filter((w) => w.length >= 2 && !stopCond.has(w));
        const sc0 = condW.filter((w) => singleCounts[0].text.includes(w)).length;
        const sc1 = condW.filter((w) => singleCounts[1].text.includes(w)).length;
        const baseCnt = sc1 > sc0 ? singleCounts[1].val : singleCounts[0].val;
        if (typeof condPctBoth.pct === 'number') {
          nBoth = Math.round(baseCnt * condPctBoth.pct);
        } else if (typeof condPctBoth.complementCount === 'number' && condPctBoth.complementCount <= baseCnt) {
          nBoth = baseCnt - condPctBoth.complementCount;
        }
      }
      if (nBoth === null && nNeither !== null) {
        const computed = singleCounts[0].val + singleCounts[1].val - (N - nNeither);
        if (computed >= 0 && computed <= Math.min(singleCounts[0].val, singleCounts[1].val)) {
          nBoth = computed;
        }
      }
      if (nBoth === null && singleCounts.length === 3 && singleCounts[2].val <= Math.min(singleCounts[0].val, singleCounts[1].val)) {
        nBoth = singleCounts[2].val;
      }
      if (nBoth === null) return null;

      let cA = { ...singleCounts[0] };
      let cB = { ...singleCounts[1] };
      if (hasExclusiveOnly && cA.val + cB.val + nBoth <= N) {
        cA.val += nBoth;
        cB.val += nBoth;
      }

      if (evAMatch && evBMatch) {
        const stopW = new Set(['một', 'học', 'sinh', 'người', 'bạn', 'được', 'chọn', 'ngẫu', 'nhiên', 'tham', 'gia', 'đội', 'biến', 'cố', 'có', 'là', 'của', 'và', 'ít', 'nhất', 'hoặc']);
        const wordsOf = (s) => normalizeViPhrase(s).split(/\s+/).filter((w) => w.length >= 2 && !stopW.has(w));
        const wA = wordsOf(evAMatch[1]);
        const wB = wordsOf(evBMatch[1]);
        const score = (clTxt, ws) => ws.filter((w) => clTxt.includes(w)).length;
        const directScore = score(cA.text, wA) + score(cB.text, wB);
        const swapScore = score(cA.text, wB) + score(cB.text, wA);
        if (swapScore > directScore) {
          [cA, cB] = [cB, cA];
        }
      }
      if (nBoth > Math.min(cA.val, cB.val) || cA.val <= 0 || cB.val <= 0) return null;
      return { N, nA: cA.val, nB: cB.val, nAB: nBoth };
    };

    // Helper to build 3-input OR 4-input multi_widget result (supports both single and multi-select radio!)
    const buildMultiPartResult = (pA, pB, pAB, labelNote) => {
      const cleanedPrompt = cleanLatex(rawContent);
      // Detect the two primary event letters in the prompt (usually A & B, or S & B, etc.)
      const singlePMatches = Array.from(cleanedPrompt.matchAll(/P\s*\(\s*([A-Z])\s*\)\s*=/g)).map((m) => m[1]);
      const sym1 = singlePMatches[0] || 'A';
      const sym2 = singlePMatches[1] || 'B';
      const condM = cleanedPrompt.match(/P\s*\(\s*([A-Z])\s*(?:\\mid|\|)\s*([A-Z])\s*\)/);
      const asksSecondGivenFirst = Boolean(condM && condM[1] === sym2 && condM[2] === sym1) && inputCount >= 4;
      const asksFirstGivenSecond = Boolean(condM && condM[1] === sym1 && condM[2] === sym2) && inputCount >= 4;
      const pCond = asksSecondGivenFirst ? pAB.div(pA) : pAB.div(pB);
      const isIndep = pAB.equals(pA.mul(pB));
      const isDual4Choice =
        Array.isArray(choices) &&
        choices.length === 4 &&
        choices.some((c) => /^\s*đúng\b/i.test(String(c.content || c.text || ''))) &&
        choices.some((c) => /độc lập/i.test(String(c.content || c.text || '')));
      const radioIdxs = selectIndependenceChoices(choices, isIndep, multipleSelect || isDual4Choice);
      const inputs = [pA.toPlainFraction(), pB.toPlainFraction(), pAB.toPlainFraction()];
      if (inputCount >= 4 || asksSecondGivenFirst || asksFirstGivenSecond) {
        inputs.push(pCond.toPlainFraction());
      }
      return {
        ok: true,
        action: 'multi_widget',
        inputs,
        choiceIndex: radioIdxs[0] ?? -1,
        choiceIndices: radioIdxs,
        steps: [
          `${labelNote}: P(${sym1})=${pA.toPlainFraction()}, P(${sym2})=${pB.toPlainFraction()}, P(${sym1}∩${sym2})=${pAB.toPlainFraction()}`,
          `Kiểm tra độc lập: P(${sym1}∩${sym2}) ${isIndep ? '=' : '≠'} P(${sym1})·P(${sym2}) ⇒ ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
        ]
      };
    };

    // Shared Discrete Sample-Space Analyzer (2 dice [any sides / colors], 52-card deck, 1 custom-sided die, coins, small ordered group)
    const computeDiscreteSampleSpace = () => {
      if (!evAMatch || !evBMatch) return null;
      const descA = evAMatch[1];
      const descB = evBMatch[1];

      // 0. Pair of dice (6x6, 6x4, 8x6, colored dice, etc.)
      const twoSeparateDiceM = lower.match(/(?:xúc xắc|súc sắc)\s+(hai mươi|mười hai|mười|tám|sáu|năm|bốn|\d+)\s*mặt[\s\S]{0,45}?(?:xúc xắc|súc sắc)\s+(hai mươi|mười hai|mười|tám|sáu|năm|bốn|\d+)\s*mặt/i);
      const colorDiceMatches = Array.from(lower.matchAll(/(?:xúc xắc|súc sắc)\s*(?:màu\s+)?(đỏ|xanh lam|xanh lá|xanh dương|xanh|trắng|đen|vàng|tím|cam)/gi)).map((m) => m[1]);
      const distinctDieColors = Array.from(new Set(colorDiceMatches));
      const isPairOfDice =
        Boolean(twoSeparateDiceM) ||
        distinctDieColors.length >= 2 ||
        /(?:cặp|đôi|hai con|2 con|2 viên|hai viên)\s*(?:xúc xắc|súc sắc)/.test(lower);
      if (isPairOfDice) {
        const sides1 = twoSeparateDiceM ? viWordToSmallInt(twoSeparateDiceM[1]) || 6 : 6;
        const sides2 = twoSeparateDiceM ? viWordToSmallInt(twoSeparateDiceM[2]) || 6 : 6;
        const space = [];
        for (let d1 = 1; d1 <= sides1; d1++) for (let d2 = 1; d2 <= sides2; d2++) space.push([d1, d2]);
        const dieColors = distinctDieColors.length >= 2 ? distinctDieColors.slice(0, 2) : null;
        const predA = buildTwoDicePredicate(descA, sides1, sides2, dieColors);
        const predB = buildTwoDicePredicate(descB, sides1, sides2, dieColors);
        if (predA && predB) {
          const totalN = BigInt(space.length);
          const nA = space.filter(predA).length;
          const nB = space.filter(predB).length;
          const nAB = space.filter((o) => predA(o) && predB(o)).length;
          if (nA > 0 && nB > 0) {
            return {
              pA: new Frac(BigInt(nA), totalN),
              pB: new Frac(BigInt(nB), totalN),
              pAB: new Frac(BigInt(nAB), totalN),
              label: `Không gian mẫu 2 xúc xắc ${sides1}×${sides2} (${space.length} kết quả)`
            };
          }
        }
      }

      // 1. 52-card deck
      if (lower.includes('52') && lower.includes('lá')) {
        const deck = buildStandard52Deck();
        const predA = buildCardPredicate(descA);
        const predB = buildCardPredicate(descB);
        if (predA && predB) {
          const nA = deck.filter(predA).length;
          const nB = deck.filter(predB).length;
          const nAB = deck.filter((c) => predA(c) && predB(c)).length;
          if (nA > 0 && nB > 0) {
            return {
              pA: new Frac(BigInt(nA), 52n),
              pB: new Frac(BigInt(nB), 52n),
              pAB: new Frac(BigInt(nAB), 52n),
              label: 'Bộ bài 52 lá'
            };
          }
        }
      }

      // 2. Single fair die (4, 6, 8, 10, 12, or 20 sides — default 6!)
      if (lower.includes('xúc xắc') || lower.includes('súc sắc')) {
        const singleSidesM = lower.match(/(?:xúc xắc|súc sắc)\s+(hai mươi|mười hai|mười|tám|sáu|năm|bốn|\d+)\s*mặt/);
        const S = singleSidesM ? viWordToSmallInt(singleSidesM[1]) || 6 : 6;
        const faces = Array.from({ length: S }, (_, i) => i + 1);
        const predA = buildDiePredicate(descA);
        const predB = buildDiePredicate(descB);
        if (predA && predB) {
          const nA = faces.filter(predA).length;
          const nB = faces.filter(predB).length;
          const nAB = faces.filter((x) => predA(x) && predB(x)).length;
          if (nA > 0 && nB > 0) {
            return {
              pA: new Frac(BigInt(nA), BigInt(S)),
              pB: new Frac(BigInt(nB), BigInt(S)),
              pAB: new Frac(BigInt(nAB), BigInt(S)),
              label: `Xúc xắc ${S} mặt`
            };
          }
        }
      }

      // 3. Fair coins (2, 3, or 4 coins — OR 1 coin flipped 2, 3, or 4 times!)
      if (lower.includes('đồng xu')) {
        const coinCntMatch =
          lower.match(/(hai|ba|bốn|\d+)\s*đồng xu/) ||
          lower.match(/(?:đồng xu[^.\n]{0,40}?)(hai|ba|bốn|\d+)\s*lần/);
        const numCoins = coinCntMatch ? viWordToSmallInt(coinCntMatch[1]) || 2 : 2;
        const space = buildCoinSampleSpace(numCoins);
        const predA = buildCoinPredicate(descA);
        const predB = buildCoinPredicate(descB);
        if (predA && predB) {
          const total = BigInt(space.length);
          const nA = space.filter(predA).length;
          const nB = space.filter(predB).length;
          const nAB = space.filter((o) => predA(o) && predB(o)).length;
          if (nA > 0 && nB > 0) {
            return {
              pA: new Frac(BigInt(nA), total),
              pB: new Frac(BigInt(nB), total),
              pAB: new Frac(BigInt(nAB), total),
              label: `Không gian mẫu ${space.length} kết quả đồng xu`
            };
          }
        }
      }

      // 4. Ordered Pair Selection Without Replacement from Small Group of N People
      if (/(?:học sinh|người|ứng viên|thành viên|nhân viên)/.test(lower) && /(?:đầu tiên|thứ nhất)/.test(descA.toLowerCase()) && /(?:thứ hai|thứ 2)/.test(descB.toLowerCase())) {
        const grpM = lower.match(/(?:từ nhóm|trong nhóm|có|gồm)\s*(hai|ba|bốn|năm|sáu|bảy|tám|\d+)\s*(?:học sinh|người|ứng viên|thành viên|nhân viên)/);
        const femaleM = lower.match(/(một|hai|ba|bốn|năm|sáu|\d+)\s*(?:học sinh|người|bạn)?\s*(?:trong số đó)?[^.\n]{0,50}?là nữ/);
        const maleM = lower.match(/(một|hai|ba|bốn|năm|sáu|\d+)\s*(?:học sinh|người|bạn)?\s*(?:trong số đó)?[^.\n]{0,50}?là nam/);
        const N = grpM ? viWordToSmallInt(grpM[1]) : null;
        let nFemale = femaleM ? viWordToSmallInt(femaleM[1]) : null;
        let nMale = maleM ? viWordToSmallInt(maleM[1]) : null;
        if (N && nFemale !== null && nMale === null) nMale = N - nFemale;
        if (N && nMale !== null && nFemale === null) nFemale = N - nMale;
        if (N && N >= 2 && nFemale !== null && nMale !== null && nFemale >= 0 && nMale >= 0 && nFemale + nMale === N) {
          const aFemale = descA.toLowerCase().includes('nữ');
          const aMale = descA.toLowerCase().includes('nam') && !aFemale;
          const bFemale = descB.toLowerCase().includes('nữ');
          const bMale = descB.toLowerCase().includes('nam') && !bFemale;
          if ((aFemale || aMale) && (bFemale || bMale)) {
            const cA = aFemale ? nFemale : nMale;
            const cB = bFemale ? nFemale : nMale;
            const sameType = (aFemale && bFemale) || (aMale && bMale);
            return {
              pA: new Frac(BigInt(cA), BigInt(N)),
              pB: new Frac(BigInt(cB), BigInt(N)),
              pAB: new Frac(BigInt(cA * (sameType ? Math.max(0, cB - 1) : cB)), BigInt(N * (N - 1))),
              label: `Chọn thứ tự 2 từ nhóm ${N} người (${nFemale} nữ, ${nMale} nam)`
            };
          }
        }
      }

      return null;
    };

    // A. Multi-Widget Questions (3 or 4 inputs + radio: 2 Dice, 1 Die, 52-Card Deck, Coins, Ordered Group, or Two-Way Table!)
    if (inputCount >= 3 && evAMatch && evBMatch) {
      const descA = evAMatch[1];
      const descB = evBMatch[1];

      const discrete = computeDiscreteSampleSpace();
      if (discrete) {
        return buildMultiPartResult(discrete.pA, discrete.pB, discrete.pAB, discrete.label);
      }

      // A4. Two-way contingency table (multi-part)
      if (table) {
        const mA = matchTableDimension(table, descA);
        const mB = matchTableDimension(table, descB);
        if (mA && mB && mA.axis !== mB.axis) {
          const rIdx = mA.axis === 'row' ? mA.idx : mB.idx;
          const cIdx = mA.axis === 'col' ? mA.idx : mB.idx;
          const countA = mA.axis === 'row' ? table.rowSums[mA.idx] : table.colSums[mA.idx];
          const countB = mB.axis === 'row' ? table.rowSums[mB.idx] : table.colSums[mB.idx];
          const joint = table.cells[rIdx][cIdx];
          const N = BigInt(table.grandTotal);
          return buildMultiPartResult(
            new Frac(BigInt(Math.round(countA)), N),
            new Frac(BigInt(Math.round(countB)), N),
            new Frac(BigInt(Math.round(joint)), N),
            `Bảng hai chiều (N=${table.grandTotal})`
          );
        }
      }
    }

    // A5. Prose Inclusion-Exclusion Population Counts (works with "Gọi A/B" OR inline "($S$), ($B$)"!)
    if (inputCount >= 3) {
      const proseVenn = parseProseVennCounts();
      if (proseVenn) {
        const N = BigInt(proseVenn.N);
        return buildMultiPartResult(
          new Frac(BigInt(proseVenn.nA), N),
          new Frac(BigInt(proseVenn.nB), N),
          new Frac(BigInt(proseVenn.nAB), N),
          `Tập hợp ${proseVenn.N} phần tử (n(A)=${proseVenn.nA}, n(B)=${proseVenn.nB}, n(A∩B)=${proseVenn.nAB})`
        );
      }
    }

    // B. Single / Multi-Select Radio Independence Check
    if (Array.isArray(choices) && choices.length >= 2) {
      const returnRadioIndep = (isIndep, steps) => {
        const idxs = selectIndependenceChoices(choices, isIndep, multipleSelect);
        if (idxs.length === 0) return null;
        return {
          ok: true,
          action: multipleSelect ? 'multi_radio' : 'radio',
          choiceIndices: idxs,
          choiceIndex: idxs[0],
          steps
        };
      };

      // B0. Subgroup counts in prose:
      //  (a) Parenthesized: "6 hộp màu xanh lam (có 3 hộp có thưởng) và 2 hộp màu xanh lá (có 1 hộp có thưởng)"
      //  (b) Two-sentence live KAV prose: "3 trong số đó có màu xanh lam, 2 trong số đó có màu xanh lá. 2 trong số những chiếc hộp màu xanh lam có chứa phần thưởng và 1 trong số những chiếc hộp màu xanh lá có chứa phần thưởng."
      const subgroupMatches = Array.from(
        clean.matchAll(/\$?(\d+)\$?\s*[^().,;\n]+?\(\s*(?:trong đó\s*)?(?:có\s*)?\$?(\d+)\$?\s*[^)]+\)/gi)
      );
      if (subgroupMatches.length === 2) {
        const n1 = Number(subgroupMatches[0][1]), k1 = Number(subgroupMatches[0][2]);
        const n2 = Number(subgroupMatches[1][1]), k2 = Number(subgroupMatches[1][2]);
        if (n1 > 0 && n2 > 0 && k1 <= n1 && k2 <= n2) {
          const isIndep = k1 * n2 === k2 * n1;
          const res = returnRadioIndep(isIndep, [
            `So sánh tỉ lệ hai nhóm: ${k1}/${n1} ${isIndep ? '=' : '≠'} ${k2}/${n2}`,
            `Kết luận: Hai biến cố ${isIndep ? 'độc lập (P(A|B)=P(A), P(B|A)=P(B), P(A∩B)=P(A)·P(B))' : 'phụ thuộc'}`
          ]);
          if (res) return res;
        }
      }

      // B0a. Two-sentence "trong số đó ... / trong số những ..." subgroup counts (without parentheses!)
      const groupTotals = Array.from(
        clean.matchAll(/\$?(\d+)\$?\s*(?:[a-zA-ZÀ-ỹ]+\s+){0,3}trong số\s*(?:đó|họ|chúng)\s+([^,.;\n]+?)(?=\s+và\s+\$?\d+|[,.;\n]|$)/gi)
      ).map((m) => ({ n: Number(m[1]), desc: normalizeViPhrase(m[2]) }));
      const groupSubs = Array.from(
        clean.matchAll(/\$?(\d+)\$?\s*(?:[a-zA-ZÀ-ỹ]+\s+){0,3}trong số\s*(?:những|các)\s+([^,.;\n]+?)(?=\s+(?:có|chứa|được|mang|là|bị|đạt|trúng)|[,.;\n]|$)/gi)
      ).map((m) => ({ k: Number(m[1]), desc: normalizeViPhrase(m[2]) }));
      if (groupTotals.length === 2 && groupSubs.length === 2) {
        const stopW = new Set(['có', 'màu', 'chiếc', 'quả', 'viên', 'cái', 'con', 'hộp', 'bóng', 'bi', 'học', 'sinh', 'người', 'những', 'các', 'là', 'được']);
        const tokSet = (s) => s.split(/\s+/).filter((w) => w.length >= 2 && !stopW.has(w));
        const overlap = (a, b) => {
          const wa = tokSet(a);
          return wa.filter((w) => b.includes(w)).length;
        };
        let [s0, s1] = groupSubs;
        const direct = overlap(groupTotals[0].desc, s0.desc) + overlap(groupTotals[1].desc, s1.desc);
        const swapped = overlap(groupTotals[0].desc, s1.desc) + overlap(groupTotals[1].desc, s0.desc);
        if (swapped > direct) [s0, s1] = [s1, s0];
        const n1 = groupTotals[0].n, n2 = groupTotals[1].n;
        const k1 = s0.k, k2 = s1.k;
        if (n1 > 0 && n2 > 0 && k1 >= 0 && k1 <= n1 && k2 >= 0 && k2 <= n2) {
          const isIndep = k1 * n2 === k2 * n1;
          const res = returnRadioIndep(isIndep, [
            `So sánh xác suất có điều kiện giữa 2 nhóm: ${k1}/${n1} ${isIndep ? '=' : '≠'} ${k2}/${n2}`,
            `Kết luận: Hai biến cố ${isIndep ? 'độc lập (P(A|B)=P(A), P(B|A)=P(B), P(A∩B)=P(A)·P(B))' : 'phụ thuộc vào nhau'}`
          ]);
          if (res) return res;
        }
      }

      // B0-books. Two-sentence 2×2 subgroup split (e.g. "Trong số những cuốn màu xanh, 3 cuốn là ... và 3 cuốn là ... . Trong số những cuốn màu đỏ, 2 cuốn là ... và 2 cuốn là ...")
      const twoWaySplits = Array.from(
        clean.matchAll(/Trong số\s*(?:những|các)\s+[^,.\n]+?,\s*(\d+)\s*[^.\n]+?\s+và\s+(\d+)\s*[^.\n]+/gi)
      ).map((m) => [Number(m[1]), Number(m[2])]);
      if (twoWaySplits.length === 2) {
        const [a, b] = twoWaySplits[0];
        const [c, d] = twoWaySplits[1];
        if (a >= 0 && b >= 0 && c >= 0 && d >= 0 && a + b > 0 && c + d > 0) {
          const isIndep = a * d === b * c;
          const res = returnRadioIndep(isIndep, [
            `Phân nhóm 2×2: nhóm 1 = (${a}, ${b}), nhóm 2 = (${c}, ${d}) ⇒ ${a}×${d} ${isIndep ? '=' : '≠'} ${b}×${c}`,
            `Kết luận: Hai biến cố ${isIndep ? 'độc lập' : 'phụ thuộc vào nhau'}`
          ]);
          if (res) return res;
        }
      }

      // B0-cards. Radio-only Card Deck (both custom small hand "từ 6 lá sau: 9 cơ, 5 bích, ..." AND standard 52-card deck!)
      if (evAMatch && evBMatch && (lower.includes('lá bài') || lower.includes('lá sau') || lower.includes('52'))) {
        const customHand = parseCustomCardHand(clean);
        const deck = customHand.length >= 3 ? customHand : (lower.includes('52') ? buildStandard52Deck() : []);
        if (deck.length >= 3) {
          const predA = buildCardPredicate(evAMatch[1]);
          const predB = buildCardPredicate(evBMatch[1]);
          if (predA && predB) {
            const N = deck.length;
            const nA = deck.filter(predA).length;
            const nB = deck.filter(predB).length;
            const nAB = deck.filter((c) => predA(c) && predB(c)).length;
            if (nA > 0 && nB > 0) {
              const isIndep = nAB * N === nA * nB;
              const res = returnRadioIndep(isIndep, [
                `Tập bài ${N} lá: n(A)=${nA}, n(B)=${nB}, n(A∩B)=${nAB}`,
                `Kiểm tra: ${nAB}/${N} ${isIndep ? '=' : '≠'} (${nA}/${N})·(${nB}/${N}) ⇒ ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
              ]);
              if (res) return res;
            }
          }
        }
      }

      // B0c. Prose Inclusion-Exclusion Counts (radio-only variant)
      const proseVennRadio = parseProseVennCounts();
      if (proseVennRadio) {
        const isIndep = proseVennRadio.nAB * proseVennRadio.N === proseVennRadio.nA * proseVennRadio.nB;
        const res = returnRadioIndep(isIndep, [
          `Kiểm tra: n(A∩B)·N = ${proseVennRadio.nAB}×${proseVennRadio.N} ${isIndep ? '=' : '≠'} n(A)·n(B) = ${proseVennRadio.nA}×${proseVennRadio.nB}`,
          `Kết luận: Hai biến cố ${isIndep ? 'độc lập' : 'phụ thuộc'}`
        ]);
        if (res) return res;
      }

      // B0d. Discrete Sample-Space (2 dice, 1 die, coins, ordered group — radio-only variant!)
      const discreteRadio = computeDiscreteSampleSpace();
      if (discreteRadio) {
        const isIndep = discreteRadio.pAB.equals(discreteRadio.pA.mul(discreteRadio.pB));
        const res = returnRadioIndep(isIndep, [
          `${discreteRadio.label}: P(A)=${discreteRadio.pA.toPlainFraction()}, P(B)=${discreteRadio.pB.toPlainFraction()}, P(A∩B)=${discreteRadio.pAB.toPlainFraction()}`,
          `Kết luận: P(A∩B) ${isIndep ? '=' : '≠'} P(A)·P(B) ⇒ ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
        ]);
        if (res) return res;
      }

      // B0b. Enumerated colored/typed item inventory (e.g. "Tâm có 1 áo sơ mi xanh lam, 1 áo sơ mi xanh lá, 1 mũ xanh lam, ...")
      if (evAMatch && evBMatch) {
        const strippedInv = clean
          .replace(/\\(?:blue|green|red|purple|pink|gold|maroon|orange|teal|gray|black|D)\s*\{\s*\\text\s*\{([^{}]+)\}\s*\}/gi, '$1')
          .replace(/\\text\s*\{([^{}]+)\}/gi, '$1')
          .replace(/\$/g, '');
        const hasClause = strippedInv.match(/(?:có|gồm|chứa)\s+([^.\n]+(?:\d+[^.\n]+){2,})/i);
        if (hasClause) {
          const rawItems = hasClause[1].split(/,|\svà\s/i);
          const parsedItems = [];
          for (const seg of rawItems) {
            const im = seg.trim().match(/^(\d+)\s+(.+)$/);
            if (im) {
              parsedItems.push({ count: Number(im[1]), desc: normalizeViPhrase(im[2]) });
            }
          }
          if (parsedItems.length >= 3) {
            const stripEventBoilerplate = (rawEv) =>
              ` ${normalizeViPhrase(rawEv)} `
                .replace(/\s+(?:món đồ|đồ vật|vật|quả bóng|viên bi|học sinh|quả|viên|lá|thẻ|chiếc|cái|con|quyển|cuốn|người)(?=\s)/g, ' ')
                .replace(/\s+(?:được chọn|được rút|được lấy|chọn được|rút được|lấy ra|có màu|là màu|có|là|màu|mang|thuộc|loại|loài)(?=\s)/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            const keyA = stripEventBoilerplate(evAMatch[1]);
            const keyB = stripEventBoilerplate(evBMatch[1]);
            if (keyA && keyB) {
              const matchAttr = (itemDesc, key) => {
                if (itemDesc.includes(key)) return true;
                const words = key.split(/\s+/).filter((w) => w.length >= 2);
                return words.length > 0 && words.every((w) => itemDesc.includes(w));
              };
              let total = 0, nA = 0, nB = 0, nAB = 0;
              for (const it of parsedItems) {
                const isA = matchAttr(it.desc, keyA);
                const isB = matchAttr(it.desc, keyB);
                total += it.count;
                if (isA) nA += it.count;
                if (isB) nB += it.count;
                if (isA && isB) nAB += it.count;
              }
              if (total > 0 && nA > 0 && nB > 0) {
                const isIndep = nAB * total === nA * nB;
                const res = returnRadioIndep(isIndep, [
                  `Đếm danh sách đồ vật (N=${total}): n(A)=${nA}, n(B)=${nB}, n(A∩B)=${nAB}`,
                  `Kiểm tra: n(A∩B)/N = ${nAB}/${total} ${isIndep ? '=' : '≠'} (${nA}/${total})·(${nB}/${total}) ⇒ ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
                ]);
                if (res) return res;
              }
            }
          }
        }
      }

      // B1. Two-way contingency table (1-part)
      if (table) {
        let rIdx = 0, cIdx = 0;
        if (evAMatch && evBMatch) {
          const mA = matchTableDimension(table, evAMatch[1]);
          const mB = matchTableDimension(table, evBMatch[1]);
          if (mA && mB && mA.axis !== mB.axis) {
            rIdx = mA.axis === 'row' ? mA.idx : mB.idx;
            cIdx = mA.axis === 'col' ? mA.idx : mB.idx;
          }
        } else {
          const quoted = Array.from(clean.matchAll(/["“]([^"”]+)["”]/g)).map((m) => m[1]);
          if (quoted.length >= 2) {
            const m1 = matchTableDimension(table, quoted[0]);
            const m2 = matchTableDimension(table, quoted[1]);
            if (m1 && m2 && m1.axis !== m2.axis) {
              rIdx = m1.axis === 'row' ? m1.idx : m2.idx;
              cIdx = m1.axis === 'col' ? m1.idx : m2.idx;
            }
          }
        }
        const lhs = table.cells[rIdx][cIdx] * table.grandTotal;
        const rhs = table.rowSums[rIdx] * table.colSums[cIdx];
        const isIndep = Math.abs(lhs - rhs) < 1e-7;
        const res = returnRadioIndep(isIndep, [
          `Từ bảng số liệu: n(A∩B)/N = ${table.cells[rIdx][cIdx]}/${table.grandTotal}, n(A)/N · n(B)/N = (${table.rowSums[rIdx]}/${table.grandTotal})·(${table.colSums[cIdx]}/${table.grandTotal})`,
          `Hai biến cố ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
        ]);
        if (res) return res;
      }

      // B2. Symbolic P(A), P(B), P(A \cap B) / P(A | B) / P(B | A) / P(A \cup B)
      const symMap = extractSymbolicProbAssignments(rawContent);
      const pA = symMap['P(A)'];
      const pB = symMap['P(B)'];
      let isIndep = null;
      if (pA && pB && symMap['P(A&B)']) {
        isIndep = symMap['P(A&B)'].equals(pA.mul(pB));
      } else if (pA && symMap['P(A|B)']) {
        isIndep = symMap['P(A|B)'].equals(pA);
      } else if (pB && symMap['P(B|A)']) {
        isIndep = symMap['P(B|A)'].equals(pB);
      } else if (pA && pB && symMap['P(A|U|B)']) {
        const pAB = pA.add(pB).sub(symMap['P(A|U|B)']);
        isIndep = pAB.equals(pA.mul(pB));
      }
      if (isIndep !== null) {
        const res = returnRadioIndep(isIndep, [
          `Kiểm tra điều kiện độc lập P(A ∩ B) = P(A)·P(B) (hoặc P(A|B) = P(A))`,
          `Kết luận: Hai biến cố ${isIndep ? 'độc lập' : 'phụ thuộc'}`
        ]);
        if (res) return res;
      }

      // B3. Word problem with 3 probabilities
      const fracs = extractProbFracsFromText(clean);
      if (fracs.length === 3) {
        const isIndepWord = fracs[2].equals(fracs[0].mul(fracs[1]));
        const res = returnRadioIndep(isIndepWord, [
          `Kiểm tra P(A)·P(B) = (${fracs[0].toPlainFraction()})·(${fracs[1].toPlainFraction()}) = ${fracs[0].mul(fracs[1]).toPlainFraction()}`,
          `So với P(A ∩ B) = ${fracs[2].toPlainFraction()} ⇒ ${isIndepWord ? 'Độc lập' : 'Phụ thuộc'}`
        ]);
        if (res) return res;
      }
    }

    return null;
  }

  /**
   * Sub-solver 4.3: Total Probability & Bayes' Theorem (`unit-test-ch4`, tree diagrams, medical tests)
   */
  function solveTotalProbAndBayes(rawContent, roundDec) {
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();

    // Pattern 1: Medical / Diagnostic test (prevalence p, sensitivity s, false-positive fp or specificity spec)
    if (
      (lower.includes('dương tính giả') || ((lower.includes('mắc bệnh') || lower.includes('nhiễm bệnh')) && (lower.includes('dương tính') || lower.includes('âm tính')))) &&
      extractProbFracsFromText(clean).length === 3
    ) {
      const nums = extractProbFracsFromText(clean);
      const one = new Frac(1n, 1n);
      const pDis = nums[0];
      const pNoDis = one.sub(pDis);
      const sens = nums[1];
      // Check if 3rd number is specificity P(- | no disease) instead of false-positive P(+ | no disease)
      const qSliceMed = extractProbQuestionSlice(clean);
      const setupMed = lower.slice(0, Math.max(0, lower.length - qSliceMed.length));
      const thirdIsSpecificity =
        !setupMed.includes('dương tính giả') &&
        /(?:không\s+(?:mắc|nhiễm)|khỏe mạnh|bình thường)[^.\n]*?âm tính|âm tính[^.\n]*?(?:không\s+(?:mắc|nhiễm)|khỏe mạnh|bình thường)/.test(setupMed);
      const fp = thirdIsSpecificity ? one.sub(nums[2]) : nums[2];
      const pPos = pDis.mul(sens).add(pNoDis.mul(fp));
      const pNeg = one.sub(pPos);

      const asksBayes =
        qSliceMed.includes('thấy kết quả') ||
        qSliceMed.includes('biết rằng') ||
        qSliceMed.includes('với điều kiện') ||
        qSliceMed.includes('khi kết quả') ||
        qSliceMed.includes('nếu kết quả') ||
        lower.includes('thấy kết quả') ||
        lower.includes('biết rằng') ||
        lower.includes('với điều kiện') ||
        lower.includes('khi kết quả');
      const givenNeg = asksBayes && /âm tính/.test(qSliceMed);
      const wantNoDis = /không\s+(?:mắc|nhiễm)\s+bệnh|khỏe mạnh/.test(qSliceMed);

      let ansFrac;
      if (!asksBayes) {
        ansFrac = /âm tính/.test(qSliceMed) && !/dương tính/.test(qSliceMed) ? pNeg : pPos;
      } else if (givenNeg) {
        const num = wantNoDis ? pNoDis.mul(one.sub(fp)) : pDis.mul(one.sub(sens));
        ansFrac = num.div(pNeg);
      } else {
        const num = wantNoDis ? pNoDis.mul(fp) : pDis.mul(sens);
        ansFrac = num.div(pPos);
      }
      const fmt = formatProbabilityOutput(ansFrac, roundDec, true);
      return {
        ok: true,
        action: 'input',
        ...fmt,
        steps: [
          `Xác suất toàn phần P(+) = P(bệnh)·P(+|bệnh) + P(không bệnh)·P(+|không bệnh) = ${pPos.toTerminatingDecimalOrFraction(6)}`,
          asksBayes
            ? `Công thức Bayes: ${fmt.latex}`
            : `Kết quả: ${fmt.latex}`
        ]
      };
    }

    // Pattern 2: Partition branches (Dây chuyền I / II, Máy 1 / 2, Nhà máy A / B, Phân xưởng I / II, Hộp 1 / 2, Tổ 1 / 2)
    const branchNounMatch = clean.match(
      /(?:^|[\s.,;:?!()"“”$])(dây chuyền|máy|phân xưởng|nhà máy|xí nghiệp|xưởng|cửa hàng|nhà cung cấp|kho|lô|nhóm|tổ|đội|hộp|túi)\s+(?:số\s*)?(III|II|I|[123]|[ABC])(?=$|[\s.,;:?!()"“”$])/i
    );
    if (branchNounMatch) {
      const noun = branchNounMatch[1].toLowerCase();
      // Split setup before question sentence ("Chọn ngẫu nhiên" / "Tính xác suất" / "Tìm xác suất")
      const qIdx = Math.max(lower.indexOf('chọn ngẫu nhiên'), lower.indexOf('lấy ngẫu nhiên'));
      const setupTxt = qIdx !== -1 ? clean.slice(0, qIdx) : clean;
      const questionTxt = qIdx !== -1 ? clean.slice(qIdx) : extractProbQuestionSlice(clean);

      const sentences = setupTxt
        .split(new RegExp(`(?<=[.!?;\\n])\\s+|,\\s*(?=(?:còn\\s+)?${noun}\\s)`, 'i'))
        .map((s) => s.trim())
        .filter(Boolean);

      const branches = [];
      for (const sent of sentences) {
        const bm = sent.match(
          new RegExp(`(?:^|[\\s.,;:?!()"“”$])${noun}\\s+(?:số\\s*)?(III|II|I|[123]|[ABC])(?=$|[\\s.,;:?!()"“”$])`, 'i')
        );
        if (!bm) continue;
        const id = bm[1].toUpperCase();
        const probs = extractProbFracsFromText(sent);
        if (probs.length >= 2) {
          branches.push({ id, prior: probs[0], rate: probs[1] });
        } else if (probs.length === 1 && sent.toLowerCase().includes('còn lại') && branches.length >= 1) {
          const usedPrior = branches.reduce((acc, b) => acc.add(b.prior), new Frac(0n, 1n));
          branches.push({ id, prior: new Frac(1n, 1n).sub(usedPrior), rate: probs[0] });
        }
      }

      if (branches.length >= 2) {
        const priorSum = branches.reduce((acc, b) => acc.add(b.prior), new Frac(0n, 1n));
        if (Math.abs(priorSum.toNumber() - 1) < 1e-6) {
          const qLow = questionTxt.toLowerCase();
          const setupLow = setupTxt.toLowerCase();
          const setupIsDefect = /(?:phế phẩm|bị lỗi|hỏng|không đạt)/.test(setupLow);
          const asksComplement =
            setupIsDefect && /(?:đạt chuẩn|chính phẩm|không bị lỗi|không hỏng|không phải phế phẩm|tốt)/.test(qLow);
          const one = new Frac(1n, 1n);
          const effBranches = branches.map((b) => ({
            ...b,
            effRate: asksComplement ? one.sub(b.rate) : b.rate
          }));
          const totalProb = effBranches.reduce((acc, b) => acc.add(b.prior.mul(b.effRate)), new Frac(0n, 1n));
          // Check if question asks for a specific branch (Bayes!) — check longest ID first so "II" beats "I"!
          const sortedBranches = [...effBranches].sort((a, b) => b.id.length - a.id.length);
          let targetBranch = null;
          for (const br of sortedBranches) {
            const qRe = new RegExp(`(?:^|[\\s.,;:?!()"“”$])${noun}\\s+(?:số\\s*)?${br.id}(?=$|[\\s.,;:?!()"“”$])`, 'i');
            if (qRe.test(questionTxt)) {
              targetBranch = br;
              break;
            }
          }

          const ansFrac = targetBranch ? targetBranch.prior.mul(targetBranch.effRate).div(totalProb) : totalProb;
          const fmt = formatProbabilityOutput(ansFrac, roundDec, true);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Công thức xác suất toàn phần: P(E) = ∑ P(Bᵢ)·P(E|Bᵢ) = ${totalProb.toTerminatingDecimalOrFraction(6)}`,
              targetBranch
                ? `Công thức Bayes cho ${noun} ${targetBranch.id}: P(B_${targetBranch.id} | E) = ${fmt.latex}`
                : `Kết quả xác suất toàn phần: ${fmt.latex}`
            ]
          };
        }
      }
    }

    return null;
  }

  /**
   * Sub-solver 4.4: Sequential Draws from 52-Card Deck or Urn/Bag/Drawer (`dependent_probability` & card draws)
   */
  function solveUrnAndDeckDraws(rawContent, slug, roundDec) {
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();

    const { explicitNoReplace: withoutReplace, explicitWithReplace: withReplace } = detectReplacementPolicy(clean);

    // A. Sequential draws from standard 52-card deck (exact pair enumeration + k-draw same predicate!)
    if (lower.includes('52') && lower.includes('lá') && (withoutReplace || withReplace || lower.includes('lần lượt'))) {
      const noRep = !withReplace;
      const kMatch = lower.match(/(?:rút|lấy|chọn)\s*(?:ngẫu nhiên\s*)?(?:lần lượt\s*)?(hai|ba|bốn|\$?\d+\$?)\s*lá/);
      const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
      const deck = buildStandard52Deck();
      const qPart = extractProbQuestionSlice(clean);
      const qLower = qPart.toLowerCase();

      // A1. "Cả hai / cả ba / tất cả ..." OR "không có lá nào là X"
      if (qLower.includes('cả hai') || qLower.includes('cả 2') || qLower.includes('cả ba') || qLower.includes('tất cả') || /không\s+(?:có\s+)?lá(?:\s+bài)?\s+nào/.test(qLower)) {
        const pred = buildCardPredicate(qPart);
        if (pred) {
          const isNone = /không\s+(?:có\s+)?lá(?:\s+bài)?\s+nào|đều\s+không/.test(qLower);
          const c = deck.filter((card) => (isNone ? !pred(card) : pred(card))).length;
          let num = 1n, den = 1n;
          for (let j = 0; j < k; j++) {
            num *= BigInt(noRep ? Math.max(0, c - j) : c);
            den *= BigInt(noRep ? 52 - j : 52);
          }
          const frac = new Frac(num, den);
          const fmt = formatProbabilityOutput(frac, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Bộ bài 52 lá có ${c} lá thỏa mãn. Rút ${k} lá ${noRep ? 'không hoàn lại' : 'có hoàn lại'}`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }
      }

      // A2. Two sequential cards with potentially different / overlapping predicates (exact 52×51 or 52×52 enumeration!)
      const secondCardM = qLower.match(/(?:thứ hai|lần hai|lần 2|lá thứ 2|sau đó|rồi)/);
      if (k === 2 && secondCardM && secondCardM.index > 0) {
        const pred1 = buildCardPredicate(qPart.slice(0, secondCardM.index));
        const pred2 = buildCardPredicate(qPart.slice(secondCardM.index));
        if (pred1 && pred2) {
          let fav = 0;
          let tot = 0;
          for (let i = 0; i < deck.length; i++) {
            for (let j = 0; j < deck.length; j++) {
              if (noRep && i === j) continue;
              tot++;
              if (pred1(deck[i]) && pred2(deck[j])) fav++;
            }
          }
          if (tot > 0) {
            const frac = new Frac(BigInt(fav), BigInt(tot));
            const fmt = formatProbabilityOutput(frac, roundDec, false);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Liệt kê chính xác ${tot} cặp rút 2 lá (${noRep ? 'không hoàn lại' : 'có hoàn lại'}): có ${fav} cặp thỏa mãn`,
                `Xác suất = ${frac.toPlainFraction()} → ${fmt.latex}`
              ]
            };
          }
        }
      }
    }

    // B. Urn / Bag / Box / Drawer Sequential Draws
    if (slug === 'dependent_probability' || withoutReplace || withReplace) {
      // Restrict inventory extraction strictly BEFORE the draw action ("Lấy", "Rút", "Chọn", "Bạn lấy")!
      const actionMatch = clean.match(/(?:Bạn\s+)?(?:Lấy|Rút|Chọn|Bốc)\s+(?:ngẫu\s+nhiên|lần\s+lượt|một|hai|ba|\$?\d+)/i);
      const inventoryText = actionMatch ? clean.slice(0, actionMatch.index) : clean.split(/\n/)[0];

      const itemPairs = [];
      const countRegex =
        /\$?(\d+)\$?\s*(?:quả bóng bàn|quả bóng tennis|quả bóng|viên bi|chiếc kẹo|cái kẹo|viên kẹo|kẹo|chiếc tất|đôi tất|quả cầu|lá thăm|bút bi|chiếc bút chì|chiếc bút|cây bút|quả táo|quả cam|quả lê|quả chuối|quả trứng|bông hoa|chiếc bánh|miếng bánh|tấm thẻ|thẻ|phiếu|cuốn sách|quyển sách|tờ giấy|chiếc áo|viên phấn|viên sỏi|chiếc cốc|cái ly|quân cờ)\s*(?:màu\s*)?([a-zA-ZÀ-ỹ]+(?:\s+[a-zA-ZÀ-ỹ]+)?)/gi;
      const stopWords = new Set(['trong', 'và', 'hoặc', 'nếu', 'khi', 'rồi', 'tiếp', 'không', 'có', 'mà', 'lấy', 'rút', 'hoàn', 'đặt', 'lần', 'ngẫu', 'ở', 'trên']);

      for (const m of inventoryText.matchAll(countRegex)) {
        let color = m[2].trim().toLowerCase();
        const words = color.split(/\s+/);
        while (words.length > 0 && stopWords.has(words[words.length - 1])) words.pop();
        color = words.join(' ').trim();
        if (color && !stopWords.has(color)) {
          itemPairs.push({ count: Number(m[1]), color });
        }
      }

      if (itemPairs.length >= 2) {
        const total = itemPairs.reduce((s, x) => s + x.count, 0);
        // Determine number of draws k (default 2, supports 3, 4)
        const actionPart = actionMatch ? clean.slice(actionMatch.index) : clean;
        const drawKMatch = actionPart.toLowerCase().match(/(?:lần lượt\s*|ngẫu nhiên\s*)(hai|ba|bốn|\$?\d+\$?)\s*(?:quả|viên|cái|chiếc|lá|bút|bông|cuốn|quyển|tờ|tấm|thẻ|phiếu)/);
        let k = drawKMatch ? viWordToSmallInt(drawKMatch[1].replace(/\$/g, '')) || 2 : 2;
        if (lower.includes('cả ba') || lower.includes('cả 3')) k = 3;
        if (lower.includes('cả bốn') || lower.includes('cả 4')) k = 4;

        const qPart = extractProbQuestionSlice(clean);
        const matchedColors = [];
        for (const ip of itemPairs) {
          let idx = qPart.indexOf(ip.color);
          while (idx !== -1) {
            matchedColors.push({ pos: idx, item: ip });
            idx = qPart.indexOf(ip.color, idx + 1);
          }
        }
        matchedColors.sort((a, b) => a.pos - b.pos);

        // Case B1: Unspecified "cùng màu" / "cùng loại" (e.g. 6 black socks, 4 white socks -> both same color)
        if ((qPart.includes('cùng màu') || qPart.includes('cùng loại')) && matchedColors.length === 0) {
          let totalFav = 0n;
          for (const ip of itemPairs) {
            let term = 1n;
            for (let j = 0; j < k; j++) {
              term *= BigInt(withoutReplace ? Math.max(0, ip.count - j) : ip.count);
            }
            totalFav += term;
          }
          let totalDen = 1n;
          for (let j = 0; j < k; j++) {
            totalDen *= BigInt(withoutReplace ? total - j : total);
          }
          const p = new Frac(totalFav, totalDen);
          const fmt = formatProbabilityOutput(p, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng số phần tử N = ${total}. Cộng xác suất các trường hợp ${k} lần lấy cùng một màu`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }

        // Case B2: "khác màu" / "khác loại" (for k = 2 draws: 1 - P(cùng màu))
        if ((qPart.includes('khác màu') || qPart.includes('khác loại')) && matchedColors.length === 0 && k === 2) {
          let sameNum = 0n;
          for (const ip of itemPairs) {
            sameNum += BigInt(withoutReplace ? ip.count * (ip.count - 1) : ip.count * ip.count);
          }
          const den = BigInt(withoutReplace ? total * (total - 1) : total * total);
          const p = new Frac(den - sameNum, den);
          const fmt = formatProbabilityOutput(p, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${total}. Xác suất hai lần khác màu = 1 - P(cùng màu)`,
              `Kết quả = ${fmt.latex}`
            ]
          };
        }

        // Case B3: All k items of one specific color ("cả hai", "cả ba", "cả bốn", "tất cả ... đều màu X")
        if ((qPart.includes('cả hai') || qPart.includes('cả ba') || qPart.includes('cả bốn') || qPart.includes('tất cả')) && matchedColors.length >= 1) {
          const c1 = matchedColors[0].item;
          let num = 1n, den = 1n;
          for (let j = 0; j < k; j++) {
            num *= BigInt(withoutReplace ? Math.max(0, c1.count - j) : c1.count);
            den *= BigInt(withoutReplace ? total - j : total);
          }
          const p = new Frac(num, den);
          const fmt = formatProbabilityOutput(p, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${total}. Lấy ${k} lần liên tiếp màu ${c1.color} (${withoutReplace ? 'không hoàn lại' : 'có hoàn lại'})`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }

        // Case B4: Two specified colors in sequence (split 1st vs 2nd draw clause so typos like "xanh đỏ" in draw 1 never hijack draw 2!)
        const secondMarkerM = qPart.match(/(?:thứ hai|lần hai|lần 2|sau đó|rồi)/);
        if (secondMarkerM && secondMarkerM.index > 0) {
          const part1 = qPart.slice(0, secondMarkerM.index);
          const part2 = qPart.slice(secondMarkerM.index);
          const c1Hits = itemPairs.filter((ip) => part1.includes(ip.color));
          const c2Hits = itemPairs.filter((ip) => part2.includes(ip.color));
          if (c1Hits.length >= 1 && c2Hits.length >= 1) {
            const firstItems = part1.includes('hoặc') ? c1Hits : [c1Hits[c1Hits.length - 1]];
            const secondItem = c2Hits[0];
            const num1 = firstItems.reduce((s, x) => s + x.count, 0);
            const sameColor = firstItems.length === 1 && firstItems[0].color === secondItem.color;
            const num2 = withoutReplace && sameColor ? secondItem.count - 1 : secondItem.count;
            const den2 = withoutReplace ? total - 1 : total;
            const prob = new Frac(BigInt(num1 * num2), BigInt(total * den2));
            const fmt = formatProbabilityOutput(prob, roundDec, false);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Tổng N = ${total}. Lần 1 (${firstItems.map((x) => x.color).join('/')}): ${num1}/${total}; Lần 2 (${secondItem.color}): ${num2}/${den2}`,
                `Xác suất = ${fmt.latex}`
              ]
            };
          }
        }

        if (matchedColors.length >= 2) {
          const first = matchedColors[0].item;
          const second = matchedColors[1].item;
          const sameColor = first.color === second.color;
          const isOrdered = /(?:thứ nhất|thứ hai|lần 1|lần 2|lần đầu|đầu tiên|trước|sau đó|rồi)/.test(qPart) || sameColor;
          const num1 = first.count;
          const num2 = withoutReplace && sameColor ? second.count - 1 : second.count;
          const den2 = withoutReplace ? total - 1 : total;
          const orderMult = isOrdered ? 1 : 2;
          const prob = new Frac(BigInt(orderMult * num1 * num2), BigInt(total * den2));
          const fmt = formatProbabilityOutput(prob, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${total}. Lần 1 (${first.color}): ${num1}/${total}; Lần 2 (${second.color}): ${num2}/${den2}`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }
      }
    }

    return null;
  }

  /**
   * Sub-solver 4.5: Venn Diagram Conditional Probability (`calculating-conditional-probability` with Graphie alt text)
   */
  function solveVennConditionalProbability(rawContent, graphAlts, roundDec) {
    const inlineAlts = Array.from(String(rawContent || '').matchAll(/!\[([^\]]{10,})\]\([^)]+\)/g)).map((m) => m[1]);
    const seenAlts = new Set();
    const allAlts = [];
    for (const a of [...(Array.isArray(graphAlts) ? graphAlts : []), ...inlineAlts]) {
      const k = String(a || '').trim().replace(/\s+/g, ' ').toLowerCase();
      if (!k || seenAlts.has(k)) continue;
      seenAlts.add(k);
      allAlts.push(String(a).trim());
    }
    if (allAlts.length === 0) return null;
    const alt = allAlts.join(' ').replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');
    if (!/venn\s+diagram/i.test(alt)) return null;

    // 1. Parse circle names: "The circles represent burgers and fries." or "circles labeled Friends of the bride and Friends of the groom."
    const circM =
      alt.match(/circles?\s+(?:represent|representing|labeled|for)\s+([^.]+)/i);
    if (!circM) return null;
    const rawCircleNames = circM[1]
      .replace(/,?\s*with\s+each\s+overlapping.*$/i, '')
      .split(/,\s*and\s+|,\s*|\s+and\s+/i)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (rawCircleNames.length < 2) return null;

    const canonCircle = (lbl) => {
      const l = lbl.toLowerCase().trim().replace(/s$/, '');
      for (let i = 0; i < rawCircleNames.length; i++) {
        const cn = rawCircleNames[i].replace(/s$/, '');
        if (l === cn || l.includes(cn) || cn.includes(l)) return i;
      }
      return -1;
    };

    // 2. Parse labeled probabilities/counts: "Burger, 30%. Fries, 10%." OR "Inside X only is 25. In the overlap is 30."
    const afterLabel = alt.split(/labeled\s+within\s+as\s+follows\.?/i)[1] || alt.slice(circM.index + circM[0].length);
    const regionPart = afterLabel.split(/(?:labeled\s+outside|outside\s+(?:of\s+)?the\s+circles?)/i)[0] || afterLabel;
    const regions = []; // { circles: Set<idx>, val: Frac }
    for (const seg of regionPart.split(/\.\s*/)) {
      const trimmed = seg.trim();
      if (!trimmed) continue;
      const m = trimmed.match(/^(.+?),\s*(\d+(?:\.\d+)?)\s*(%)?$/);
      if (m) {
        const nameParts = m[1].split(/\s+and\s+|,\s*/i).map((s) => s.trim()).filter(Boolean);
        const set = new Set();
        for (const np of nameParts) {
          const idx = canonCircle(np);
          if (idx !== -1) set.add(idx);
        }
        if (set.size > 0) {
          let f = Frac.fromNumberString(m[2]);
          if (m[3] === '%') f = f.div(new Frac(100n, 1n));
          regions.push({ circles: set, val: f });
        }
        continue;
      }
      // Prose region sentence fallback: "Inside Friends of the bride only is 25" / "In the overlap is 30"
      const numM = trimmed.match(/(\d+(?:\.\d+)?)\s*(%)?(?!.*\d)/);
      if (!numM) continue;
      let f = Frac.fromNumberString(numM[1]);
      if (numM[2] === '%') f = f.div(new Frac(100n, 1n));
      const lowSeg = trimmed.toLowerCase();
      if (rawCircleNames.length === 2 && /\b(?:overlap|both|intersection|giao)\b/.test(lowSeg)) {
        regions.push({ circles: new Set([0, 1]), val: f });
      } else {
        const set = new Set();
        for (let i = 0; i < rawCircleNames.length; i++) {
          const stem = rawCircleNames[i].replace(/s$/, '');
          if (stem && lowSeg.includes(stem)) set.add(i);
        }
        if (set.size > 0) regions.push({ circles: set, val: f });
      }
    }
    if (regions.length < 2) return null;

    // 3. Extract target & condition phrases from $P(A \mid B)$ (cleanLatex first so \left(...\right) & \text{...} normalize!)
    const pCondM = cleanLatex(rawContent).match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
    if (!pCondM) return null;
    const tgtPhrase = normalizeViPhrase(pCondM[1]);
    const condPhrase = normalizeViPhrase(pCondM[2]);

    // 4. Map Vietnamese phrase -> circle index via VI<->EN bilingual lexicon + ordered prompt list alignment!
    const biLexicon = [
      ['sunroof', ['cửa sổ trời', 'sunroof']],
      ['2 door', ['2 cửa', 'hai cửa', '2 doors']],
      ['4 door', ['4 cửa', 'bốn cửa', '4 doors']],
      ['bride', ['cô dâu', 'bride']],
      ['groom', ['chú rể', 'groom']],
      ['burger', ['bánh mì kẹp thịt', 'burger', 'hăm bơ gơ']],
      ['frie', ['khoai tây chiên', 'khoai chiên', 'fries']],
      ['permanent', ['nhuộm vĩnh viễn', 'uốn vĩnh viễn', 'uốn', 'permanent']],
      ['haircut', ['cắt tóc', 'haircut']],
      ['dye', ['nhuộm tóc', 'nhuộm', 'dye']],
      ['glass', ['đeo kính', 'mắt kính', 'kính', 'glasses']],
      ['brace', ['niềng răng', 'braces']],
      ['soccer', ['bóng đá', 'đá bóng', 'soccer']],
      ['basketball', ['bóng rổ', 'basketball']],
      ['coffee', ['cà phê', 'coffee']],
      ['tea', ['trà', 'tea']],
      ['dog', ['chó', 'dog']],
      ['cat', ['mèo', 'cat']],
      ['bike', ['xe đạp', 'bike']],
      ['bus', ['xe buýt', 'bus']],
      ['car', ['ô tô', 'xe hơi', 'car']],
      ['math', ['toán', 'math']],
      ['science', ['khoa học', 'science']],
      ['music', ['âm nhạc', 'nhạc', 'music']],
      ['sport', ['thể thao', 'sport']],
      ['swim', ['bơi', 'swim']],
      ['run', ['chạy', 'run']],
      ['chocolate', ['sô cô la', 'chocolate']],
      ['vanilla', ['vani', 'vanilla']],
      ['pizza', ['pizza']],
      ['soda', ['nước ngọt', 'soda']],
      ['spanish', ['tây ban nha', 'spanish']],
      ['french', ['tiếng pháp', 'pháp', 'french']],
      ['band', ['ban nhạc', 'nhạc cụ', 'band']],
      ['choir', ['hợp xướng', 'dàn đồng ca', 'choir']]
    ];

    // Also try extracting explicit parenthesized Vietnamese list matching circle count: e.g. "(Nhuộm, Cắt tóc, Nhuộm vĩnh viễn)"
    let orderedViNames = [];
    const parenLists = Array.from(rawContent.matchAll(/\(([^()]+)\)/g));
    for (const pl of parenLists) {
      const items = pl[1].split(/,|và/i).map((x) => normalizeViPhrase(x)).filter(Boolean);
      if (items.length === rawCircleNames.length) {
        orderedViNames = items;
        break;
      }
    }

    const matchViToCircleIdx = (viPhrase) => {
      // Priority 1: Ordered parenthesized list (longest phrase match first so "nhuộm vĩnh viễn" beats "nhuộm"!)
      if (orderedViNames.length === rawCircleNames.length) {
        const ranked = orderedViNames
          .map((vn, idx) => ({ vn, idx }))
          .sort((a, b) => b.vn.length - a.vn.length);
        for (const r of ranked) {
          if (r.vn && viPhrase.includes(r.vn)) return r.idx;
        }
      }
      // Priority 2: Bilingual lexicon (longest Vietnamese keyword match first!)
      const matches = [];
      for (const [enStem, viKeys] of biLexicon) {
        const cIdx = rawCircleNames.findIndex((c) => c.includes(enStem) || enStem.includes(c.replace(/s$/, '')));
        if (cIdx === -1) continue;
        for (const vk of viKeys) {
          if (viPhrase.includes(vk)) matches.push({ cIdx, len: vk.length });
        }
      }
      if (matches.length > 0) {
        matches.sort((a, b) => b.len - a.len);
        return matches[0].cIdx;
      }
      // Priority 3: Direct English word overlap
      for (let i = 0; i < rawCircleNames.length; i++) {
        if (viPhrase.includes(rawCircleNames[i].replace(/s$/, ''))) return i;
      }
      return -1;
    };

    const idxA = matchViToCircleIdx(tgtPhrase);
    const idxB = matchViToCircleIdx(condPhrase);
    if (idxA === -1 || idxB === -1 || idxA === idxB) return null;

    let pB = new Frac(0n, 1n);
    let pAB = new Frac(0n, 1n);
    for (const reg of regions) {
      if (reg.circles.has(idxB)) {
        pB = pB.add(reg.val);
        if (reg.circles.has(idxA)) pAB = pAB.add(reg.val);
      }
    }
    if (pB.isZero()) return null;

    const ansFrac = pAB.div(pB);
    const fmt = formatProbabilityOutput(ansFrac, roundDec, false);
    return {
      ok: true,
      action: 'input',
      ...fmt,
      steps: [
        `Đọc sơ đồ Venn: P(${rawCircleNames[idxA]} ∩ ${rawCircleNames[idxB]}) = ${pAB.toTerminatingDecimalOrFraction(4)}, P(${rawCircleNames[idxB]}) = ${pB.toTerminatingDecimalOrFraction(4)}`,
        `P(${tgtPhrase} | ${condPhrase}) = ${ansFrac.toPlainFraction()} = ${fmt.latex}`
      ]
    };
  }

  /**
   * CH4 Master Probability Dispatcher
   */
  function solveChapter4Probability(rawContent, choices, slug, inputCount = 1, multipleSelect = false, graphAlts = [], answerForms = null) {
    if (!rawContent) return null;
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();
    const roundDec = detectRoundingDecimals(rawContent);
    const forceDecimal =
      Array.isArray(answerForms) &&
      answerForms.includes('decimal') &&
      !answerForms.includes('proper') &&
      !answerForms.includes('improper');
    const table = parseTwoWayTable(rawContent);

    // 1. Compound Event Verbal / Symbolic Interpretation (`interpret-probabilities-compound-events`)
    if (
      slug === 'interpret-probabilities-compound-events' ||
      (Array.isArray(choices) &&
        choices.length >= 2 &&
        (lower.includes('biểu thị điều gì') ||
          lower.includes('có ý nghĩa gì') ||
          lower.includes('biểu diễn xác suất') ||
          lower.includes('giải thích ý nghĩa') ||
          lower.includes('diễn giải')))
    ) {
      const interp = solveCompoundEventInterpretation(rawContent, choices);
      if (interp && interp.ok) return interp;
    }

    // 2. Multi-Widget (3/4 inputs + single/multi radio) & 1-Part Independence (`identifying-dependent-and-independent-events`)
    const indep = solveIndependenceQuestion(rawContent, choices, slug, inputCount, table, multipleSelect);
    if (indep && indep.ok) return indep;

    // 2b. Venn Diagram Conditional Probability (`calculating-conditional-probability` with Graphie alt text)
    const venn = solveVennConditionalProbability(rawContent, graphAlts, roundDec);
    if (venn && venn.ok) return venn;

    // 3. Total Probability & Bayes' Theorem (`unit-test-ch4`, tree diagrams, medical tests)
    const bayes = solveTotalProbAndBayes(rawContent, roundDec);
    if (bayes && bayes.ok) return bayes;

    // 4. Sequential Draws (Urn/Bag/Drawer & 52-Card Deck without/with replacement)
    const draws = solveUrnAndDeckDraws(rawContent, slug, roundDec);
    if (draws && draws.ok) return draws;

    // 5. Explicit Symbolic Probability Calculation: Given P(A), P(B), P(A ∩ B), P(A | B) -> compute target!
    // Handles c4-mult-reverse (given P(A), P(A∩B) -> P(B|A)) AND c4-cond-formula-fractions!
    const symMap = extractSymbolicProbAssignments(rawContent);
    if (Object.keys(symMap).length >= 2) {
      // Strip $ before scanning so "Tính $P(B \mid A)$." matches cleanly!
      const cleanNoDollar = cleanLatex(rawContent.replace(/\$/g, ' '));
      const targetMatches = Array.from(cleanNoDollar.matchAll(/P\s*\(\s*([^)=]+?)\s*\)(?!\s*=\s*(?:\\frac|\d))/g));
      if (targetMatches.length > 0) {
        const tExpr = targetMatches[targetMatches.length - 1][1].replace(/\s+/g, '');
        let ansFrac = null;

        const condM = tExpr.match(/^([A-Z])(?:\\mid|\|)([A-Z])$/);
        const capM = tExpr.match(/^([A-Z])\\cap([A-Z])$/);
        const cupM = tExpr.match(/^([A-Z])\\cup([A-Z])$/);

        if (condM) {
          const [, u, v] = condM;
          if (symMap[`P(${u}&${v})`] && symMap[`P(${v})`]) {
            ansFrac = symMap[`P(${u}&${v})`].div(symMap[`P(${v})`]);
          } else if (symMap[`P(${v}|${u})`] && symMap[`P(${u})`] && symMap[`P(${v})`]) {
            ansFrac = symMap[`P(${v}|${u})`].mul(symMap[`P(${u})`]).div(symMap[`P(${v})`]);
          }
        } else if (capM) {
          const [, u, v] = capM;
          if (symMap[`P(${u})`] && symMap[`P(${v}|${u})`]) ansFrac = symMap[`P(${u})`].mul(symMap[`P(${v}|${u})`]);
          else if (symMap[`P(${v})`] && symMap[`P(${u}|${v})`]) ansFrac = symMap[`P(${v})`].mul(symMap[`P(${u}|${v})`]);
          else if (symMap[`P(${u})`] && symMap[`P(${v})`] && symMap[`P(${u}|U|${v})`]) {
            ansFrac = symMap[`P(${u})`].add(symMap[`P(${v})`]).sub(symMap[`P(${u}|U|${v})`]);
          }
        } else if (cupM) {
          const [, u, v] = cupM;
          if (symMap[`P(${u})`] && symMap[`P(${v})`] && symMap[`P(${u}&${v})`]) {
            ansFrac = symMap[`P(${u})`].add(symMap[`P(${v})`]).sub(symMap[`P(${u}&${v})`]);
          }
        }

        if (ansFrac) {
          const hasFractionInput = rawContent.includes('\\frac');
          const fmt = formatProbabilityOutput(ansFrac, roundDec, !hasFractionInput);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Áp dụng công thức xác suất có điều kiện / quy tắc nhân cho ${tExpr}`,
              `Kết quả: ${fmt.latex}`
            ]
          };
        }
      }
    }

    // 6. Two-Way Contingency Table Conditional / Joint / Marginal Probability (`calculating-conditional-probability`)
    if (table) {
      let targetDim = null;
      let condDim = null;

      // 6a. Explicit $P(\text{target} \mid \text{cond})$ (cleanLatex first so \text{ | } becomes |!)
      const pCondMatch = cleanLatex(rawContent).match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
      if (pCondMatch) {
        targetDim = matchTableDimension(table, pCondMatch[1]);
        condDim = matchTableDimension(table, pCondMatch[2]);
      }

      // 6b. Verbal Vietnamese conditional phrasing after the table
      if (!targetDim || !condDim) {
        const lastPipe = rawContent.lastIndexOf('|');
        const postTable = lastPipe !== -1 ? clean.slice(lastPipe + 1) : clean;
        const postNorm = normalizeViPhrase(postTable);

        const condMarkers = ['biết rằng', 'với điều kiện là', 'với điều kiện', 'nếu biết', 'khi biết', 'trong số'];
        for (const cm of condMarkers) {
          const idx = postNorm.indexOf(cm);
          if (idx !== -1) {
            if (idx < postNorm.indexOf('xác suất') || postNorm.indexOf('xác suất') === -1) {
              const xsPos = postNorm.indexOf('xác suất', idx);
              if (xsPos !== -1) {
                condDim = matchTableDimension(table, postNorm.slice(idx + cm.length, xsPos));
                targetDim = matchTableDimension(table, postNorm.slice(xsPos + 8));
              }
            } else {
              const xsPos = postNorm.indexOf('xác suất');
              targetDim = matchTableDimension(table, postNorm.slice(xsPos + 8, idx));
              condDim = matchTableDimension(table, postNorm.slice(idx + cm.length));
            }
            break;
          }
        }

        // 6c. Implicit subpopulation selection: "Chọn ngẫu nhiên một học sinh lớp 10... Tính xác suất học sinh đó đi bộ"
        if (!targetDim || !condDim) {
          const xsPos = postNorm.indexOf('xác suất');
          if (xsPos !== -1) {
            const selectClause = postNorm.slice(0, xsPos);
            const targetClause = postNorm.slice(xsPos + 8);
            const selDim = matchTableDimension(table, selectClause);
            const tgtDim = matchTableDimension(table, targetClause);
            if (selDim && tgtDim && selDim.axis !== tgtDim.axis) {
              condDim = selDim;
              targetDim = tgtDim;
            }
          }
        }
      }

      if (targetDim && condDim && targetDim.axis !== condDim.axis) {
        const rIdx = targetDim.axis === 'row' ? targetDim.idx : condDim.idx;
        const cIdx = targetDim.axis === 'col' ? targetDim.idx : condDim.idx;
        const cellCount = table.cells[rIdx][cIdx];
        const condTotal = condDim.axis === 'row' ? table.rowSums[condDim.idx] : table.colSums[condDim.idx];
        if (condTotal > 0) {
          const frac = new Frac(BigInt(Math.round(cellCount)), BigInt(Math.round(condTotal)));
          const fmt = formatProbabilityOutput(frac, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Từ bảng hai chiều: số phần tử giao n(A∩B) = ${cellCount}, tổng điều kiện n(${condDim.raw}) = ${condTotal}`,
              `P(${targetDim.raw} | ${condDim.raw}) = ${cellCount}/${condTotal} = ${fmt.latex}`
            ]
          };
        }
      }
    }

    // 7. Word-Problem Conditional Probability, General Multiplication & Sequential Dependent Probability
    const cleanedRawForCondCheck = cleanLatex(rawContent);
    const hasExplicitCondNotation = /P\s*\([^|)]+(?:\\mid|\|)[^)]+\)/.test(cleanedRawForCondCheck);
    const hasExplicitVerbalPBlock = /P\s*\(\s*\\text\s*\{/.test(rawContent);
    if (
      slug === 'calculating-conditional-probability' ||
      slug === 'probability-general-multiplication' ||
      slug === 'dependent_probability' ||
      lower.includes('với điều kiện') ||
      lower.includes('biết rằng') ||
      lower.includes('xác suất') ||
      hasExplicitCondNotation ||
      hasExplicitVerbalPBlock
    ) {
      // Strip markdown image alt text ![...](...) so diagram descriptions NEVER pollute numeric probabilities!
      const cleanNoImg = clean.replace(/!\[[^\]]*\]\([^)]+\)/g, ' ');
      const probFracs = extractProbFracsFromText(cleanNoImg);
      const hasFracInPrompt = cleanNoImg.includes('\\frac') || cleanNoImg.includes('\\dfrac');
      const qSentence = extractProbQuestionSlice(cleanNoImg);

      // 7a0. Explicit Verbal P(\text{...}) = <val> Block (handles \begin{align} ... \\ ... \end{align} even with "chọn ngẫu nhiên" in intro or without word "xác suất"!)
      const verbalPEntries = parseVerbalPAssignments(rawContent);
      if (verbalPEntries.length >= 2) {
        const unwrappedQ = cleanLatex(
          rawContent
            .replace(/\\begin\{align\*?\}[\s\S]*?\\end\{align\*?\}/g, ' ')
            .replace(/\\text\s*\{([^{}]*)\}/g, '$1')
            .replace(/\\left\(|\\right\)/g, (m) => (m.includes('(') ? '(' : ')'))
            .replace(/\$/g, ' ')
        );
        const stopW = new Set(['sinh', 'viên', 'học', 'người', 'khách', 'hàng', 'xác', 'suất', 'gọi', 'là', 'một', 'được', 'chọn', 'đó', 'có']);
        const scorePhrase = (entryLabel, targetSnippet) => {
          if (!entryLabel || !targetSnippet) return 0;
          if (targetSnippet.includes(entryLabel) || entryLabel.includes(targetSnippet)) return 100 + entryLabel.length;
          const words = entryLabel.split(/\s+/).filter((w) => w.length >= 2 && !stopW.has(w));
          if (words.length === 0) return 0;
          const hits = words.filter((w) => targetSnippet.includes(w)).length;
          return hits * 10 + (hits / words.length);
        };

        const pCondQ = unwrappedQ.match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
        const jointEntry =
          verbalPEntries.find((e) => e.isJoint) ||
          (verbalPEntries.length >= 3
            ? verbalPEntries.reduce((min, e) => (e.frac.toNumber() < min.frac.toNumber() ? e : min), verbalPEntries[0])
            : null);
        const singleEntries = verbalPEntries.filter((e) => e !== jointEntry);

        let condSnippet = '';
        let targetSnippet = '';
        if (pCondQ) {
          targetSnippet = normalizeViPhrase(pCondQ[1]);
          condSnippet = normalizeViPhrase(pCondQ[2]);
        } else {
          const qNorm = normalizeViPhrase(unwrappedQ);
          for (const cm of ['biết rằng', 'với điều kiện là', 'với điều kiện', 'nếu biết', 'khi biết']) {
            const idx = qNorm.indexOf(cm);
            if (idx !== -1) {
              const after = qNorm.slice(idx + cm.length);
              const xsIdx = after.indexOf('xác suất');
              if (xsIdx !== -1) {
                condSnippet = after.slice(0, xsIdx).trim();
                targetSnippet = after.slice(xsIdx + 8).trim();
              } else {
                condSnippet = after.trim();
                targetSnippet = qNorm.slice(0, idx).trim();
              }
              break;
            }
          }
        }

        if (jointEntry && singleEntries.length >= 1 && condSnippet) {
          let chosenMarginal = singleEntries[0];
          let bestScore = -1;
          for (const se of singleEntries) {
            const sc = scorePhrase(se.label, condSnippet);
            if (sc > bestScore) {
              bestScore = sc;
              chosenMarginal = se;
            }
          }
          if (chosenMarginal && !chosenMarginal.frac.isZero()) {
            let condFrac = jointEntry.frac.div(chosenMarginal.frac);
            // Handle complement target P(không A | B) = 1 - P(A | B) when targetSnippet negates the non-conditioned event
            const otherEntry = singleEntries.find((e) => e !== chosenMarginal);
            if (
              otherEntry &&
              targetSnippet &&
              /(?:^|\s)không(?=\s|$)/.test(targetSnippet) &&
              !/(?:^|\s)không(?=\s|$)/.test(otherEntry.label)
            ) {
              condFrac = new Frac(1n, 1n).sub(condFrac);
            }
            const preferDec = forceDecimal || roundDec !== null || !hasFracInPrompt;
            const fmt = formatProbabilityOutput(condFrac, roundDec, preferDec);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Từ bảng xác suất: P(A ∩ B) = ${jointEntry.frac.toTerminatingDecimalOrFraction(4)}, P(điều kiện: ${chosenMarginal.label}) = ${chosenMarginal.frac.toTerminatingDecimalOrFraction(4)}`,
                `P(A | B) = ${condFrac.toPlainFraction()} → ${fmt.latex}`
              ]
            };
          }
        }

        // Union query P(A hoặc B) = P(A) + P(B) - P(A và B)
        if (jointEntry && singleEntries.length === 2 && /hoặc|\\cup|\u222a/i.test(unwrappedQ)) {
          const unionFrac = singleEntries[0].frac.add(singleEntries[1].frac).sub(jointEntry.frac);
          const fmt = formatProbabilityOutput(unionFrac, roundDec, forceDecimal || roundDec !== null || !hasFracInPrompt);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Công thức cộng: P(A ∪ B) = P(A) + P(B) - P(A ∩ B) = ${unionFrac.toPlainFraction()}`,
              `Kết quả: ${fmt.latex}`
            ]
          };
        }
      }

      // 7a. Conditional probability with 3 prose numbers (P(A), P(B), P(A ∩ B)) — e.g. 0.3 vanilla, 0.2 sundae, 0.15 both!
      if (
        (slug === 'calculating-conditional-probability' || lower.includes('biết rằng') || lower.includes('với điều kiện') || hasExplicitCondNotation) &&
        probFracs.length === 3
      ) {
        // CRITICAL: Never let "chọn ngẫu nhiên" inside an INTRO sentence (BEFORE the 3 probabilities!) truncate setupRaw!
        const lastAlignEnd = clean.lastIndexOf('\\end{align');
        const probNumPositions = Array.from(cleanLatex(cleanNoImg).matchAll(/(?:\\frac\{\d+\}\{\d+\}|\d+\.\d+|\d+\s*%)/g)).map((m) => m.index);
        const minSplitFloor = Math.max(
          lastAlignEnd !== -1 ? lastAlignEnd : 0,
          probNumPositions.length >= 3 ? probNumPositions[2] : 0
        );
        const splitCands = [
          lower.lastIndexOf('chọn ngẫu nhiên'),
          lower.lastIndexOf('biết rằng'),
          lower.lastIndexOf('với điều kiện'),
          lower.lastIndexOf('tính xác suất'),
          lower.lastIndexOf('tìm xác suất'),
          lower.lastIndexOf('tính $p('),
          lower.lastIndexOf('tìm $p('),
          lower.lastIndexOf('tính p('),
          lower.lastIndexOf('tìm p(')
        ].filter((idx) => idx > minSplitFloor);
        const qSplitIdx = splitCands.length > 0 ? Math.min(...splitCands) : -1;
        const setupRaw = qSplitIdx > 0 ? clean.slice(0, qSplitIdx) : clean;
        // Split on newlines / \\ / , / ; BEFORE calling cleanLatex per chunk so \n is NEVER collapsed into space!
        const setupPre = setupRaw
          .replace(/(\d)\s*\{\s*,\s*\}\s*(\d)/g, '$1.$2')
          .replace(/(\d),(\d)/g, '$1.$2')
          .replace(/\\begin\{align\*?\}|\\end\{align\*?\}/g, '\n')
          .replace(/\\{2,}/g, '\n')
          .replace(/\\text\s*\{([^{}]*)\}/g, '$1')
          .replace(/\\left\(|\\right\)/g, (m) => (m.includes('(') ? '(' : ')'))
          .replace(/&/g, ' ');
        const qPart = cleanLatex(
          (qSplitIdx > 0 ? clean.slice(qSplitIdx) : clean)
            .replace(/\\text\s*\{([^{}]*)\}/g, '$1')
            .replace(/\\left\(|\\right\)/g, (m) => (m.includes('(') ? '(' : ')'))
        );

        const clauseEntries = [];
        const clauseChunks = setupPre.split(/\n+|,|;|(?=\bP\s*\()|(?:^|\s)và(?=\s*(?:xác suất|\$?\d))/i);
        for (const ch of clauseChunks) {
          const pf = extractProbFracsFromText(ch);
          if (pf.length === 1) {
            const normC = normalizeViPhrase(cleanLatex(ch)).replace(/\d+(?:\.\d+)?%?/g, '').trim();
            const isJoint = /(?:^|\s)(?:cả|vừa)(?=\s|$)/.test(normC) || normC.includes(' và ');
            clauseEntries.push({ frac: pf[0], text: normC, isJoint });
          }
        }

        const jointEntry = clauseEntries.find((e) => e.isJoint) || clauseEntries.reduce((min, e) => (e.frac.toNumber() < min.frac.toNumber() ? e : min), clauseEntries[0]);
        const singleEntries = clauseEntries.filter((e) => e !== jointEntry);

        let condSnippet = normalizeViPhrase(qPart);
        const pCondInQ = qPart.match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
        if (pCondInQ) {
          condSnippet = normalizeViPhrase(pCondInQ[2]);
        } else {
          for (const cm of ['biết rằng', 'với điều kiện', 'nếu biết', 'khi biết']) {
            const idx = condSnippet.indexOf(cm);
            if (idx !== -1) {
              const after = condSnippet.slice(idx + cm.length);
              const xsIdx = after.indexOf('xác suất');
              condSnippet = xsIdx !== -1 ? after.slice(0, xsIdx) : after;
              break;
            }
          }
        }

        let chosenMarginal = singleEntries[0]?.frac;
        let bestScore = -1;
        for (const se of singleEntries) {
          const words = se.text.split(/\s+/).filter((w) => w.length >= 2 && !['sinh', 'viên', 'học', 'người', 'khách', 'hàng', 'xác', 'suất', 'gọi', 'là', 'một'].includes(w));
          const score = words.filter((w) => condSnippet.includes(w)).length;
          if (score > bestScore) {
            bestScore = score;
            chosenMarginal = se.frac;
          }
        }

        if (jointEntry && chosenMarginal && !chosenMarginal.isZero()) {
          const condFrac = jointEntry.frac.div(chosenMarginal);
          const fmt = formatProbabilityOutput(condFrac, roundDec, forceDecimal || (!hasFracInPrompt && slug !== 'calculating-conditional-probability'));
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Xác định P(A ∩ B) = ${jointEntry.frac.toPlainFraction()} và xác suất điều kiện P(B) = ${chosenMarginal.toPlainFraction()}`,
              `P(A | B) = P(A ∩ B) / P(B) = ${fmt.latex}`
            ]
          };
        }
      }

      // 7b. Conditional probability with 2 numbers (joint <= marginal)
      const asksCond =
        slug === 'calculating-conditional-probability' ||
        (slug !== 'probability-general-multiplication' &&
          slug !== 'dependent_probability' &&
          (lower.includes('biết rằng') || lower.includes('với điều kiện') || hasExplicitCondNotation));

      if (asksCond && probFracs.length === 2) {
        const [f0, f1] = probFracs;
        const joint = f0.toNumber() <= f1.toNumber() ? f0 : f1;
        const marginal = f0.toNumber() <= f1.toNumber() ? f1 : f0;
        if (!marginal.isZero()) {
          const condFrac = joint.div(marginal);
          const fmt = formatProbabilityOutput(condFrac, roundDec, forceDecimal || (!hasFracInPrompt && slug !== 'calculating-conditional-probability'));
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Áp dụng công thức xác suất có điều kiện: P(A|B) = P(A ∩ B) / P(B) = (${joint.toPlainFraction()}) / (${marginal.toPlainFraction()})`,
              `Kết quả: ${fmt.latex}`
            ]
          };
        }
      }

      // 7c. General Multiplication & Dependent Probability — 1 repeated independent rate p^k or (1-p)^k!
      if (
        (slug === 'probability-general-multiplication' ||
          lower.includes('độc lập') ||
          lower.includes('không ảnh hưởng') ||
          /cả\s*(?:hai|2|ba|3|bốn|4)/.test(qSentence)) &&
        probFracs.length === 1
      ) {
        const p = probFracs[0];
        const kMatch = qSentence.match(/cả\s*(hai|ba|bốn|\$?\d+\$?)/);
        const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
        const isComp = /(?:đều\s+không|không\s+(?:được|bị|rút|trúng|chọn|có|phải|vượt|thành công))/.test(qSentence);
        const base = isComp ? new Frac(1n, 1n).sub(p) : p;
        let prod = new Frac(1n, 1n);
        for (let i = 0; i < k; i++) prod = prod.mul(base);
        const fmt = formatProbabilityOutput(prod, roundDec, true);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [
            `Mỗi lượt độc lập có xác suất ${isComp ? `1 - ${p.toTerminatingDecimalOrFraction(4)} = ` : ''}${base.toTerminatingDecimalOrFraction(4)}`,
            `Cả ${k} lượt: (${base.toTerminatingDecimalOrFraction(4)})^${k} = ${fmt.latex}`
          ]
        };
      }

      // 7c2. Equal-sector spinner / wheel repeated independent spins:
      //  - "vòng quay được chia thành 6 phần bằng nhau ... quay hai lần ... quay vào số 6, sau đó quay vào số 2" -> (1/6)^2
      //  - "bánh xe được chia thành 24 ô bằng nhau ... có 2 ô không có thưởng ... quay hai lần ... đều không trúng ô không có thưởng" -> (22/24)^2
      if (
        probFracs.length === 0 &&
        !lower.includes('diễn giải') &&
        !lower.includes('biến cố') &&
        (slug === 'probability-general-multiplication' || lower.includes('vòng quay') || lower.includes('bánh xe'))
      ) {
        const sectorsM = clean.match(/(?:vòng quay|bánh xe)[^.\n]*?\$?(\d+)\$?\s*(?:phần|ô)\s*bằng\s*nhau/i);
        const indepSpin =
          lower.includes('không ảnh hưởng') ||
          lower.includes('độc lập') ||
          lower.includes('quay hai lần') ||
          lower.includes('quay 2 lần') ||
          lower.includes('quay bánh xe hai lần') ||
          lower.includes('quay ba lần') ||
          lower.includes('quay 3 lần');
        if (sectorsM && indepSpin) {
          const N = Number(sectorsM[1]);
          if (N >= 2 && N <= 50) {
            const spinsM = lower.match(/quay\s*(?:bánh xe\s*|vòng quay\s*)?(hai|ba|bốn|\$?\d+\$?)\s*lần/);
            const k = spinsM ? viWordToSmallInt(spinsM[1].replace(/\$/g, '')) || 2 : 2;
            const badSectorsM = lower.match(/có\s*\$?(\d+)\$?\s*ô\s*(?:không có thưởng|phá sản|trống|mất lượt|kí hiệu|ký hiệu)/);
            if (badSectorsM) {
              const M = Number(badSectorsM[1]);
              if (M >= 1 && M < N) {
                const wantAvoidBad = /(?:đều\s+không\s+(?:trúng|rơi)|không\s+(?:trúng|rơi\s+vào)\s+ô\s*(?:không có thưởng|phá sản|b)|không có lượt quay nào)/.test(qSentence);
                const fav = wantAvoidBad ? N - M : M;
                const frac = new Frac(BigInt(fav) ** BigInt(k), BigInt(N) ** BigInt(k));
                const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
                return {
                  ok: true,
                  action: 'input',
                  ...fmt,
                  steps: [
                    `Bánh xe ${N} ô (có ${M} ô đặc biệt), mỗi lượt độc lập: ${fav}/${N}`,
                    `Xác suất ${k} lượt liên tiếp = (${fav}/${N})^${k} = ${frac.toPlainFraction()} → ${fmt.latex}`
                  ]
                };
              }
            }
            const frac = new Frac(1n, BigInt(N) ** BigInt(k));
            const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Vòng quay ${N} phần bằng nhau, mỗi lần quay độc lập có xác suất 1/${N}`,
                `Xác suất ${k} lần liên tiếp = (1/${N})^${k} = ${frac.toPlainFraction()} → ${fmt.latex}`
              ]
            };
          }
        }
      }

      // 7d0. 1-D Frequency Table + Sequential Draws Without/With Replacement!
      // Handles horizontal 2-row tables ("Lớp | $10^\text{}$ | $11^\text{}$ | $12^\text{}$\nSố học sinh | 7 | 18 | 5")
      // AND vertical 2-column tables ("| Lớp | Số học sinh |\n| 10 | 7 |\n| 11 | 18 |\n| 12 | 5 |")!
      if (probFracs.length === 0 && !table) {
        const cleanFreqCell = (c) =>
          String(c || '')
            .replace(/\^\s*\\text\s*\{\s*\}/g, '')
            .replace(/\$/g, '')
            .replace(/\*\*/g, '')
            .replace(/[{}]/g, '')
            .trim();
        const dataRows = extractMarkdownTableRows(rawContent, { keepSep: false })
          .map((cells) => cells.map(cleanFreqCell))
          .filter((cells) => cells.length >= 2);

        let freqItems = []; // [{ label, norm, fullNorm, count }]
        if (dataRows.length === 2 && dataRows[0].length >= 3 && dataRows[1].length === dataRows[0].length) {
          // Horizontal frequency table: Row 0 = labels, Row 1 = counts
          const row0 = dataRows[0];
          const row1 = dataRows[1];
          const startCol = /^\d+$/.test(row1[0]) ? 0 : 1;
          const rowPrefix = startCol === 1 ? normalizeViPhrase(row0[0]) : '';
          const parsed = [];
          for (let c = startCol; c < row0.length; c++) {
            const cnt = Number(row1[c]);
            if (Number.isFinite(cnt) && cnt >= 0) {
              const lbl = row0[c];
              parsed.push({ label: lbl, norm: normalizeViPhrase(lbl), fullNorm: rowPrefix ? `${rowPrefix} ${normalizeViPhrase(lbl)}` : normalizeViPhrase(lbl), count: cnt });
            }
          }
          if (parsed.length >= 2 && !parsed.some((p) => /tổng|total/i.test(p.norm))) {
            freqItems = parsed;
          } else if (parsed.length >= 3) {
            freqItems = parsed.filter((p) => !/tổng|total/i.test(p.norm));
          }
        } else if (dataRows.length >= 3 && dataRows[0].length === 2) {
          // Vertical 2-column frequency table
          const colPrefix = normalizeViPhrase(dataRows[0][0]);
          const parsed = [];
          for (let r = 1; r < dataRows.length; r++) {
            const cnt = Number(dataRows[r][1]);
            if (Number.isFinite(cnt) && cnt >= 0 && !/tổng|total/i.test(dataRows[r][0])) {
              const lbl = dataRows[r][0];
              parsed.push({ label: lbl, norm: normalizeViPhrase(lbl), fullNorm: colPrefix ? `${colPrefix} ${normalizeViPhrase(lbl)}` : normalizeViPhrase(lbl), count: cnt });
            }
          }
          if (parsed.length >= 2) freqItems = parsed;
        }

        if (freqItems.length >= 2) {
          const N = freqItems.reduce((s, it) => s + it.count, 0);
          // CRITICAL: Slice STRICTLY AFTER the markdown table so table headers ("Lớp 10 | 11 | 12") are NEVER matched as targets!
          const rawLines = clean.split('\n');
          let lastTableLineIdx = -1;
          for (let li = 0; li < rawLines.length; li++) {
            if (rawLines[li].includes('|')) lastTableLineIdx = li;
          }
          const postTableRaw = lastTableLineIdx !== -1 ? rawLines.slice(lastTableLineIdx + 1).join('\n') : clean;
          const postTableQ = extractProbQuestionSlice(postTableRaw);
          const qNorm = normalizeViPhrase(postTableQ.replace(/\^\s*\\text\s*\{\s*\}/g, ''));

          const hits = [];
          for (const it of freqItems) {
            let pos = it.fullNorm && it.fullNorm.length >= 2 ? qNorm.indexOf(it.fullNorm) : -1;
            if (pos === -1 && it.norm) {
              const re = new RegExp(`(?:^|\\s)${it.norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|\\s|[.,;?!])`);
              const mm = qNorm.match(re);
              if (mm) pos = mm.index;
            }
            if (pos !== -1) hits.push({ pos, item: it });
          }
          hits.sort((a, b) => a.pos - b.pos);

          if (N > 1 && hits.length >= 1) {
            // Detect replacement STRICTLY on post-table instructions first (handles "không đặt trả lại" vs "đặt trả lại"!)
            const repPost = detectReplacementPolicy(postTableRaw);
            const repAll = detectReplacementPolicy(clean);
            const explicitNoReplace = repPost.explicitNoReplace || repAll.explicitNoReplace;
            const explicitWithReplace = !explicitNoReplace && (repPost.explicitWithReplace || repAll.explicitWithReplace);
            const noReplace = explicitNoReplace || !explicitWithReplace;

            const kMatch =
              postTableQ.match(/cả\s*(hai|ba|bốn|\$?\d+\$?)/) ||
              postTableQ.match(/(?:chọn|rút|lấy)\s*(?:ngẫu nhiên\s*)?(một|hai|ba|bốn|\$?\d+\$?)\s*(?:học sinh|bạn|tờ|người|lá)/) ||
              postTableRaw.toLowerCase().match(/(?:chọn|rút|lấy)\s*(?:ngẫu nhiên\s*)?(hai|ba|bốn|\$?\d+\$?)\s*(?:học sinh|bạn|tờ|người|lá)/);
            const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
            const isComp = /(?:đều\s+không|không\s+(?:học|thuộc|phải|được|rút|chọn|là))/.test(postTableQ);

            let num = 1n, den = 1n;
            if (hits.length >= 2 && k === 2 && !isComp) {
              const isOrdered = /(?:đầu tiên|thứ nhất|thứ hai|lần đầu|lần hai|lần 1|lần 2|sau đó|rồi)/.test(postTableQ);
              const mult = isOrdered ? 1n : 2n;
              num = mult * BigInt(hits[0].item.count) * BigInt(hits[1].item.count);
              den = BigInt(N) * BigInt(noReplace ? N - 1 : N);
            } else {
              const M = hits[0].item.count;
              const fav0 = isComp ? N - M : M;
              for (let j = 0; j < k; j++) {
                num *= BigInt(noReplace ? Math.max(0, fav0 - j) : fav0);
                den *= BigInt(noReplace ? N - j : N);
              }
            }
            const frac = new Frac(num, den);
            const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Từ bảng tần số: tổng N = ${N}, nhóm "${hits[0].item.label}" có ${hits[0].item.count}, rút ${k} (${noReplace ? 'không hoàn lại' : 'có hoàn lại'}${isComp ? ', phần bù' : ''})`,
                `Xác suất = ${frac.toPlainFraction()} → ${fmt.latex}`
              ]
            };
          }
        }
      }

      // 7d0b. \begin{array} (\boxed{\text{...}} OR \text{...}) \end{array} Baking / Cooking Raffle (N distinct slips drawn without replacement!)
      if (probFracs.length === 0 && /\\begin\{array\}[\s\S]*?\\end\{array\}/.test(rawContent)) {
        const arrM = rawContent.match(/\\begin\{array\}[\s\S]*?\\end\{array\}/);
        const arrBody = arrM ? arrM[0] : '';
        const boxedCount = (arrBody.match(/\\boxed\s*\{/g) || []).length;
        const slipCount = boxedCount > 0 ? boxedCount : (arrBody.match(/\\text\s*\{[^}]+\}/g) || []).length;
        if (slipCount >= 3) {
          const N = slipCount;
          const rep = detectReplacementPolicy(clean);
          const noReplace = rep.explicitNoReplace || !rep.explicitWithReplace;
          const isComp = /(?:đều\s+không|không\s+(?:rút|chọn|lấy|được))/.test(qSentence);
          let frac;
          if (isComp) {
            frac = noReplace
              ? new Frac(BigInt((N - 1) * (N - 2)), BigInt(N * (N - 1)))
              : new Frac(BigInt((N - 1) * (N - 1)), BigInt(N * N));
          } else {
            frac = noReplace
              ? new Frac(1n, BigInt(N * (N - 1)))
              : new Frac(1n, BigInt(N * N));
          }
          const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Có ${N} lá thăm phân biệt (${noReplace ? 'giữ lại / không hoàn lại' : 'đặt lại'}${isComp ? ', cả 2 đều KHÔNG rút trúng 1 lá mong muốn' : ', mỗi người rút trúng đúng 1 lá riêng'})`,
              `Xác suất = ${frac.toPlainFraction()} → ${fmt.latex}`
            ]
          };
        }
      }

      // 7d. Population N with M favorable, choose k without replacement!
      if (probFracs.length === 0) {
        const popSubSame = cleanNoImg.match(/(?:gồm|có|từ)\s*\$?(\d+)\$?\s*[^.;\n]+?(?:trong đó\s*có|có)\s*\$?(\d+)\$?/i);
        const popSubClass = cleanNoImg.match(/trong\s+(?:một\s+)?(?:lớp|nhóm|đội|phòng|hộp|túi|bộ|trường|gia đình|câu lạc bộ)\s*(?:học\s*)?(?:có\s*)?\$?(\d+)\$?\s*[^.;\n]*?,\s*(?:trong đó\s*)?có\s*\$?(\d+)\$?/i);
        const popSubCross = cleanNoImg.match(/(?:có|gồm|trong)\s*\$?(\d+)\$?\s*[^.\n]+?\.\s*\$?(\d+)\$?\s*(?:[a-zA-ZÀ-ỹ]+\s+){0,3}trong số\s*(?:họ|đó|chúng|những)/i);
        const matchedPop = popSubSame || popSubClass || popSubCross;

        let N = null, M = null;
        if (matchedPop) {
          N = Number(matchedPop[1]);
          M = Number(matchedPop[2]);
        }
        if (N && M && N > 1 && M >= 1 && M < N) {
          const kMatch =
            qSentence.match(/cả\s*(hai|ba|bốn|\$?\d+\$?)/) ||
            lower.match(/(?:chọn|rút|lấy)\s*(?:ngẫu nhiên\s*)?(hai|ba|bốn|\$?\d+\$?)/);
          const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
          const repPop = detectReplacementPolicy(cleanNoImg);
          const withRepPop = repPop.explicitWithReplace && !repPop.explicitNoReplace;

          // Mixed 2-stage ordered draw (e.g. "đoán ĐÚNG ở lượt đầu tiên và đoán SAI ở lượt thứ hai" -> M/N * (N-M)/(N-1))!
          const isMixedTrueFalse =
            k === 2 &&
            ((/(?:đúng|trúng|có|thành công)[^.\n]*(?:lượt đầu|thứ nhất|lần đầu|lần 1)[^.\n]*và[^.\n]*(?:sai|trượt|không|thất bại)[^.\n]*(?:lượt thứ hai|thứ hai|lần hai|lần 2)/i.test(qSentence)) ||
              (/(?:sai|trượt|không|thất bại)[^.\n]*(?:lượt đầu|thứ nhất|lần đầu|lần 1)[^.\n]*và[^.\n]*(?:đúng|trúng|có|thành công)[^.\n]*(?:lượt thứ hai|thứ hai|lần hai|lần 2)/i.test(qSentence)));

          // Check if question asks for the opposite "còn lại" group (e.g. "6 thuận tay trái, những người còn lại thuận tay phải" -> asks "thuận tay phải")
          const restTraitM = cleanNoImg.match(/(?:những\s+\S+\s+|số\s+)?còn lại\s+([^,.;\n]+)/i);
          const restTrait = restTraitM ? normalizeViPhrase(restTraitM[1]) : '';
          const asksRestTrait = restTrait.length >= 4 && normalizeViPhrase(qSentence).includes(restTrait) && !/không/.test(qSentence);

          const isComp =
            !isMixedTrueFalse &&
            (asksRestTrait ||
              /(?:đều\s+không|đều\s+sai|không\s+(?:có\s+)?(?:học sinh|bạn|người|ai|viên|lá|quả|chiếc|công nhân)?\s*nào|không\s+(?:rút|chọn|lấy|trúng|đúng|làm|thuận|phải|có))/.test(qSentence));

          let num = 1n, den = 1n;
          if (isMixedTrueFalse) {
            num = BigInt(M) * BigInt(N - M);
            den = BigInt(N) * BigInt(withRepPop ? N : N - 1);
          } else {
            const fav0 = isComp ? N - M : M;
            for (let j = 0; j < k; j++) {
              num *= BigInt(withRepPop ? fav0 : Math.max(0, fav0 - j));
              den *= BigInt(withRepPop ? N : N - j);
            }
          }
          const frac = new Frac(num, den);
          const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              isMixedTrueFalse
                ? `Tổng N = ${N}, M = ${M}, phần bù N - M = ${N - M}: chọn 1 đúng & 1 sai theo thứ tự = (${M}/${N})·(${N - M}/${withRepPop ? N : N - 1})`
                : `Tổng N = ${N}, số phần tử thỏa mãn ${isComp ? `(phần bù N - M) = ${N - M}` : `M = ${M}`}, chọn ${k} ${withRepPop ? 'có hoàn lại' : 'không hoàn lại'}`,
              `Xác suất = ${frac.toPlainFraction()} → ${fmt.latex}`
            ]
          };
        }
      }

      // 7e. Captain Yến vs Pirate Minh Conditional Ship-Duel (ALL 4 two-party + single-party outcomes, either fires first, works on Quiz, Unit Test & Course Challenge!)
      if (/(?:thuyền trưởng|thuyển trưởng)/.test(lower) && lower.includes('cướp biển') && probFracs.length === 2) {
        const pCaptain = probFracs[0];
        const pPirate = probFracs[1];
        // CRITICAL: Strip setup sentences ("Nếu tàu của Yến bị bắn trúng, Yến sẽ luôn bắn trượt. ... Minh sẽ luôn bắn trượt.")
        // so setup clauses NEVER pollute pirateMisses / captainMisses!
        const lastSetupAnchor = lower.lastIndexOf('luôn bắn trượt');
        const postSetup =
          lastSetupAnchor !== -1
            ? lower.slice(lastSetupAnchor + 'luôn bắn trượt'.length).replace(/^[.\s]+/, '')
            : lower;
        const duelSentM = postSetup.match(/(?:nếu|giả sử|khi|biết rằng)?[^?\n]*?bắn\s+trước[^?]*/i);
        const duelBlock = duelSentM ? duelSentM[0] : postSetup;
        const outcomeIdx = duelBlock.lastIndexOf('xác suất');
        const outcomeClause = outcomeIdx !== -1 ? duelBlock.slice(outcomeIdx) : postSetup;

        const pirateFirst = /(?:cướp biển(?:\s+minh)?|minh)\s+bắn\s+trước/.test(duelBlock);
        const p1 = pirateFirst ? pPirate : pCaptain;
        const p2 = pirateFirst ? pCaptain : pPirate;
        const one = new Frac(1n, 1n);

        const pirateHits = /(?:cướp biển(?:\s+minh)?|minh)\s+(?:đều\s+|sẽ\s+)?bắn\s+trúng/.test(outcomeClause);
        const pirateMisses = /(?:cướp biển(?:\s+minh)?|minh)\s+(?:đều\s+|sẽ\s+)?(?:bắn\s+trượt|không\s+bắn\s+trúng)/.test(outcomeClause);
        const captainHits = /(?:thuyền trưởng(?:\s+yến)?|thuyển trưởng(?:\s+yến)?|yến)\s+(?:đều\s+|sẽ\s+)?bắn\s+trúng/.test(outcomeClause);
        const captainMisses = /(?:thuyền trưởng(?:\s+yến)?|thuyển trưởng(?:\s+yến)?|yến)\s+(?:đều\s+|sẽ\s+)?(?:bắn\s+trượt|không\s+bắn\s+trúng)/.test(outcomeClause);

        const asksBothHit =
          /bắn trúng tàu của nhau/.test(outcomeClause) ||
          (captainHits && pirateHits) ||
          (/cả\s*(?:hai|2|thuyền trưởng|thuyển trưởng|cướp biển)[^?]*bắn trúng/.test(outcomeClause) && !/bắn trượt/.test(outcomeClause) && !(captainHits ^ pirateHits));
        const asksBothMiss =
          (captainMisses && pirateMisses) ||
          (/bắn trượt/.test(outcomeClause) && !/bắn trúng/.test(outcomeClause) && (/cả\s*(?:hai|2)/.test(outcomeClause) || /cùng\s+bắn\s+trượt/.test(outcomeClause) || /tàu của nhau/.test(outcomeClause)));

        let ansFrac;
        let desc;
        if (asksBothHit) {
          ansFrac = new Frac(0n, 1n);
          desc = 'Người bắn trước trúng thì tàu người kia bị bắn trúng nên luôn bắn trượt ⇒ P(cả hai trúng) = 0';
        } else if (asksBothMiss) {
          ansFrac = one.sub(p1).mul(one.sub(p2));
          desc = `Cả hai đều bắn trượt = (1 - ${p1.toPlainFraction()}) × (1 - ${p2.toPlainFraction()})`;
        } else if ((captainHits || captainMisses) && (pirateHits || pirateMisses)) {
          // Two-party mixed outcome (one hits, one misses!)
          const firstMisses = pirateFirst ? pirateMisses : captainMisses;
          if (firstMisses) {
            ansFrac = one.sub(p1).mul(p2);
            desc = `Người bắn trước trượt (${one.sub(p1).toPlainFraction()}) và người sau bắn trúng (${p2.toPlainFraction()})`;
          } else {
            ansFrac = p1;
            desc = `Người bắn trước trúng (${p1.toPlainFraction()}) ⇒ người sau chắc chắn bắn trượt (1) ⇒ ${p1.toPlainFraction()}`;
          }
        } else if (captainHits || pirateHits) {
          // Single-party hit question
          const targetIsFirst = (pirateFirst && pirateHits) || (!pirateFirst && captainHits);
          ansFrac = targetIsFirst ? p1 : one.sub(p1).mul(p2);
          desc = targetIsFirst
            ? `Người bắn trước bắn trúng: ${p1.toPlainFraction()}`
            : `Người bắn sau bắn trúng = người trước trượt (${one.sub(p1).toPlainFraction()}) × (${p2.toPlainFraction()})`;
        } else if (captainMisses || pirateMisses) {
          // Single-party miss question
          const targetIsFirst = (pirateFirst && pirateMisses) || (!pirateFirst && captainMisses);
          ansFrac = targetIsFirst ? one.sub(p1) : one.sub(one.sub(p1).mul(p2));
          desc = targetIsFirst
            ? `Người bắn trước bắn trượt: 1 - ${p1.toPlainFraction()}`
            : `Người bắn sau bắn trượt = 1 - P(người sau bắn trúng)`;
        } else {
          ansFrac = one.sub(p1).mul(p2);
          desc = `Quy tắc nhân có điều kiện: (1 - ${p1.toPlainFraction()}) × ${p2.toPlainFraction()}`;
        }

        const fmt = formatProbabilityOutput(ansFrac, roundDec, false);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [desc, `Kết quả: ${fmt.latex}`]
        };
      }

      // 7e2. Generic dependent 2-stage conditional probability fallback (works on Quizzes, Unit Test & Course Challenge too!)
      if (
        (slug === 'dependent_probability' ||
          (!asksCond && /(?:nếu|khi)[^.,;\n]*(?:trượt|không trúng|thất bại|không thành công|sai)/.test(lower))) &&
        probFracs.length === 2
      ) {
        let p1 = probFracs[0];
        const p2 = probFracs[1];
        const stage1Comp =
          /(?:nếu|khi|biết)[^.,;\n]*(?:trượt|không trúng|thất bại|không thành công|sai)/.test(lower) &&
          /(?:trượt|không trúng|thất bại|không thành công|sai)/.test(qSentence);
        if (stage1Comp) {
          p1 = new Frac(1n, 1n).sub(p1);
        }
        const prod = p1.mul(p2);
        const fmt = formatProbabilityOutput(prod, roundDec, forceDecimal || roundDec !== null);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [
            `Quy tắc nhân xác suất 2 bước: (${p1.toPlainFraction()}) × (${p2.toPlainFraction()}) = ${prod.toPlainFraction()}`,
            `Kết quả: ${fmt.latex}`
          ]
        };
      }

      // 7f. General Multiplication Rule (2, 3, or k sequential stages — works on Exercises, Quizzes, Unit Test & Course Challenge!)
      const isInclusionExclusionOrUnion =
        /biến cố xung khắc|biểu đồ venn|\bhoặc\b|\\cup|uống cả|tin cả hai|chọn cả|nuôi cả|thích cả/i.test(lower) ||
        (choices.length >= 2 && inputCount >= 1);
      const looksLikeMultRule =
        !isInclusionExclusionOrUnion &&
        (slug === 'probability-general-multiplication' ||
          (!asksCond &&
            (/(?:cả\s*(?:hai|2|ba|3|bốn|4)|tất cả|liên tiếp|cùng\s+(?:xảy ra|mưa|trúng|thành công|được)|\bvà\b)/.test(qSentence) ||
              /(?:nếu|trong số|vòng\s*2|lần\s*(?:thứ\s*)?2|giai đoạn)/.test(lower))));
      if (looksLikeMultRule && probFracs.length >= 2) {
        const prod = probFracs.reduce((acc, f) => acc.mul(f), new Frac(1n, 1n));
        const fmt = formatProbabilityOutput(prod, roundDec, forceDecimal || !hasFracInPrompt);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [
            `Áp dụng quy tắc nhân xác suất cho ${probFracs.length} giai đoạn: ${probFracs.map((f) => f.toTerminatingDecimalOrFraction(4)).join(' × ')}`,
            `Kết quả: ${fmt.latex}`
          ]
        };
      }
    }

    return null;
  }

  // =========================================================================
  // 7. Master Question Dispatcher (Unified Entry Point for All 25 Exercises)
  // =========================================================================
  function solveFullQuestion(info = {}, slug = '') {
    const rawContent = String(info.rawQuestionContent || (info.candidates || [])[0] || '')
      .replace(/^\[\/\/\]:\s*\([^)]*\)\s*$/gm, '')
      .trim();
    const choices = info.choices || [];
    const widgetType = info.widgetType || 'expression';
    const multipleSelect = Boolean(info.multipleSelect);
    const widgetInputMatches = (rawContent.match(/\[\[☃\s*(?:numeric-input|input-number|expression)\b/gi) || []).length;
    const inputCount = Math.max(Number(info.inputCount) || 0, widgetInputMatches) || 1;
    const graphAlts = info.graphAlts || [];

    const isRadioQuestion = widgetType === 'radio';
    const finalizePlan = (plan) => {
      if (!plan || !plan.ok) return null;
      if (widgetType === 'orderer' && plan.action !== 'orderer') return null;
      if (widgetType === 'grapher' && plan.action !== 'grapher' && !(plan.action === 'multi_widget' && plan.grapher)) return null;
      if (widgetType === 'label_image' && plan.action !== 'label_image') return null;
      if (widgetType === 'categorizer' && plan.action !== 'categorizer') return null;
      if (widgetType === 'sorter' && plan.action !== 'sorter' && plan.action !== 'multi_widget') return null;
      if (widgetType === 'matcher' && plan.action !== 'matcher' && plan.action !== 'multi_widget') return null;
      if (widgetType === 'dropdown' && plan.action !== 'dropdown') return null;
      if (widgetType === 'multi_widget' && plan.action !== 'multi_widget') {
        // If `rawContent` only has ONE interactive widget alongside passive `image`/`explanation`/`video` widgets, allow single-widget actions!
        const nonRadioInteractive = (rawContent.match(/\[\[☃\s*(?:numeric-input|input-number|expression|dropdown|categorizer|matcher|sorter|orderer)\b/gi) || []).length;
        const hasRadioW = /\[\[☃\s*radio\b/i.test(rawContent) || choices.length >= 2;
        const trulyMulti = (hasRadioW && nonRadioInteractive > 0) || nonRadioInteractive >= 2 || inputCount >= 2;
        if (trulyMulti || !['radio', 'multi_radio', 'input', 'dropdown', 'grapher'].includes(plan.action)) return null;
      }
      if (isRadioQuestion && plan.action === 'input') {
        if (choices.length >= 2) {
          const matchedIdx = matchPlanToRadioChoice(plan, choices);
          if (matchedIdx !== -1) {
            return {
              ...plan,
              action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndex: matchedIdx,
              choiceIndices: [matchedIdx]
            };
          }
        }
        // HARD INVARIANT: NEVER emit action='input' on a radio multiple-choice question!
        return null;
      }
      return plan;
    };

    // 0a. Toán lớp 10 dedicated solver priority when on ANY Toán 10 exercise / quiz / unit test / course challenge
    let t10Mod = root.KAVSolverToan10;
    if (!t10Mod && typeof module !== 'undefined' && typeof require === 'function') {
      try { t10Mod = require('./solver_toan10.js'); } catch (_) {}
    }
    const isOnToan10Url = typeof location !== 'undefined' && /toan-lop-10|xcb21687ae903a43d/i.test(String(location.pathname || ''));
    const isExplicitT10 = Boolean(t10Mod && typeof t10Mod.solveToan10Question === 'function' && (t10Mod.isToan10Slug(slug) || isOnToan10Url));
    if (isExplicitT10) {
      const t10Res = finalizePlan(t10Mod.solveToan10Question(info, slug));
      if (t10Res) return t10Res;
    }

    // 0b. Toán lớp 11 dedicated solver priority when on ANY Toán 11 exercise / quiz / unit test / course challenge
    let t11Mod = root.KAVSolverToan11;
    if (!t11Mod && typeof module !== 'undefined' && typeof require === 'function') {
      try { t11Mod = require('./solver_toan11.js'); } catch (_) {}
    }
    const isOnToan11Url = typeof location !== 'undefined' && /toan-lop-11|xe94abefcd88472f9/i.test(String(location.pathname || ''));
    const isExplicitT11 = Boolean(t11Mod && typeof t11Mod.solveToan11Question === 'function' && (t11Mod.isToan11Slug(slug) || isOnToan11Url));
    if (isExplicitT11 && !isExplicitT10) {
      const t11Res = finalizePlan(t11Mod.solveToan11Question(info, slug));
      if (t11Res) return t11Res;
    }

    // 1. Piecewise Definite Integral (`integrating-piecewise-functions` — split cleanly at breakpoints!)
    if (rawContent.includes('\\begin{cases}') && (rawContent.includes('\\int') || rawContent.includes('\u222b'))) {
      const pw = finalizePlan(solvePiecewiseIntegral(rawContent, choices, widgetType));
      if (pw) return pw;
    }

    // 2. Standard Indefinite / Definite Integral (Ch3 core)
    const intCandidates = info.candidates || (rawContent ? [rawContent] : []);
    // Also build a substituted candidate when a stem defines "$f(x) = |x+2|$" and asks "$\int_a^b f(x) dx$"!
    const expandedIntCandidates = [...intCandidates];
    if (rawContent && (rawContent.includes('\\int') || rawContent.includes('\u222b')) && !rawContent.includes('\\begin{cases}')) {
      const fnDefsForSub = extractFunctionDefs(rawContent);
      if (fnDefsForSub.length > 0) {
        const sp = extractIntegralSpec(rawContent);
        if (sp && sp.integrand) {
          let subIntegrand = sp.integrand;
          let changed = false;
          for (const d of fnDefsForSub) {
            const re = new RegExp(`\\b${d.name}\\s*\\(\\s*${sp.variable}\\s*\\)`, 'g');
            if (re.test(subIntegrand)) {
              subIntegrand = subIntegrand.replace(re, `(${d.expr})`);
              changed = true;
            }
          }
          if (changed) {
            const rebuilt = sp.isDefinite
              ? `\\int_{${sp.lowerBound}}^{${sp.upperBound}} ${subIntegrand} d${sp.variable}`
              : `\\int ${subIntegrand} d${sp.variable}`;
            expandedIntCandidates.unshift(rebuilt);
          }
        }
      }
    }
    for (const cand of expandedIntCandidates) {
      if (!cand || (!cand.includes('\\int') && !cand.includes('\u222b'))) continue;
      const lc = rawContent.toLowerCase();
      if (
        lc.includes('diện tích của hình phẳng') ||
        lc.includes('diện tích hình phẳng') ||
        lc.includes('diện tích miền') ||
        lc.includes('tổng diện tích') ||
        lc.includes('thể tích') ||
        (cand.split(/\\int|\u222b/).length - 1 >= 2)
      ) {
        break;
      }
      const res = solveIntegralLatex(cand, { hasPlusCOutside: info.hasPlusCOutside !== false });
      if (res.ok) {
        if (widgetType === 'radio') {
          if (choices.length > 0) {
            const matchedIdx = matchPlanToRadioChoice(res, choices);
            if (matchedIdx !== -1) {
              return { ...res, action: 'radio', choiceIndex: matchedIdx };
            }
          }
          // Do NOT emit action='input' on a radio question — let universal derivative verifier run!
          continue;
        }
        return { ...res, action: 'input' };
      }
    }

    // 3. Initial Value Problem f'(x) -> f(a) (`indefinite-integrals`)
    const ivp = finalizePlan(solveInitialValueProblem(rawContent, choices, widgetType));
    if (ivp) return ivp;

    // 4. Adjacent Integral Properties & Graph Areas (`definite-integral-properties-2`, `understanding-the-fundamental-theorem-of-calculus`)
    const adj = finalizePlan(solveAdjacentIntegralProperties(rawContent, graphAlts, choices, widgetType));
    if (adj) return adj;

    // 5. Area Between Curves & Volumes of Cross-Sections (`area-between-*`, `volumes-*`)
    const av = finalizePlan(solveAreaAndVolume(rawContent, choices, widgetType, slug, graphAlts));
    if (av) return av;

    // 6. Chapter 1 Derivatives, Critical Points, Extrema, Continuity & Monotonicity
    const ch1 = finalizePlan(solveChapter1Extrema(rawContent, choices, multipleSelect, slug, widgetType));
    if (ch1) return ch1;

    // 7. Chapter 4 Probability (Compound events, 5-part & 1-part independence, urns, tables, Venn diagrams, multiplication, conditional, Bayes)
    const ch4 = finalizePlan(solveChapter4Probability(rawContent, choices, slug, inputCount, multipleSelect, graphAlts, info.answerForms || null));
    if (ch4) return ch4;

    // 8. Universal Numerical Derivative Verifier for ANY Radio Indefinite Integral (u-sub, by-parts, composite trig/exp/log!)
    const uniInt = finalizePlan(solveUniversalRadioIndefiniteIntegral(rawContent, intCandidates, choices, widgetType));
    if (uniInt) return uniInt;

    // 9. Chapter 1 Asymptotes (TCĐ, TCN, TCX), Linear-Sub Antiderivatives & Dropdown Monotonicity/Extrema
    const asym = finalizePlan(solveChapter1AsymptotesAndDropdown(rawContent, choices, widgetType, info.dropdownOptions || []));
    if (asym) return asym;

    // 10. Chapter 1 Pure Graph Alt-Text Analyzer (extreme-values-from-graphs / f'(x) graphs without formula)
    const graphCh1 = finalizePlan(solveChapter1FromGraphAlt(rawContent, graphAlts, choices, multipleSelect, widgetType));
    if (graphCh1) return graphCh1;

    // 11. Chapter 2 3D Coordinates & Vectors (Oxyz: projections, symmetry, distance, midpoint, dot product)
    const ch2 = finalizePlan(solveChapter2Oxyz(rawContent, choices, widgetType));
    if (ch2) return ch2;

    // 12. Universal Toán 11 & Toán 10 fallbacks (when slug is unknown or cross-grade review; never leak explicit Grade 10 into Grade 11!)
    if (t11Mod && typeof t11Mod.solveToan11Question === 'function' && !isExplicitT11 && !isExplicitT10) {
      const t11Fallback = finalizePlan(t11Mod.solveToan11Question(info, slug));
      if (t11Fallback) return t11Fallback;
    }
    if (t10Mod && typeof t10Mod.solveToan10Question === 'function' && !isExplicitT10 && !isExplicitT11) {
      const t10Fallback = finalizePlan(t10Mod.solveToan10Question(info, slug));
      if (t10Fallback) return t10Fallback;
    }

    return { ok: false, reason: 'Chuyển qua cơ chế học gợi ý nâng cao / dò đáp án tự động' };
  }

  /**
   * Converts arbitrary LaTeX (including from Hints!) into real MathQuill keystrokes
   * so MathQuill always fires its `edit` callback and enables "Kiểm tra kết quả".
   */
  function latexToKeystrokes(rawLatex) {
    const s = cleanLatex(String(rawLatex || ''))
      .replace(/\\left|\\right/g, '')
      .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
      .replace(/\\cdot/g, '*')
      .replace(/\\times/g, '*')
      .replace(/\u2212/g, '-')
      .replace(/\u03C0/g, '\\pi')
      .trim();
    const keys = [];

    function skipWs(str, pos) {
      let k = pos;
      while (k < str.length && /\s/.test(str[k])) k++;
      return k;
    }

    function readBraced(str, startIdx) {
      const i0 = skipWs(str, startIdx);
      if (str[i0] !== '{') return { content: str[i0] || '', next: i0 + 1 };
      let depth = 0;
      let j = i0;
      for (; j < str.length; j++) {
        if (str[j] === '{') depth++;
        else if (str[j] === '}') {
          depth--;
          if (depth === 0) return { content: str.slice(i0 + 1, j), next: j + 1 };
        }
      }
      return { content: str.slice(i0 + 1), next: str.length };
    }

    function hasTopLevelAddSub(expr) {
      let bDepth = 0;
      let pDepth = 0;
      let firstNonWs = true;
      for (let k = 0; k < expr.length; k++) {
        const ch = expr[k];
        if (/\s/.test(ch)) continue;
        if (ch === '{') bDepth++;
        else if (ch === '}') bDepth = Math.max(0, bDepth - 1);
        else if (ch === '(') pDepth++;
        else if (ch === ')') pDepth = Math.max(0, pDepth - 1);
        else if (bDepth === 0 && pDepth === 0 && !firstNonWs && (ch === '+' || ch === '-')) {
          return true;
        }
        firstNonWs = false;
      }
      return false;
    }

    function walk(str, inSup = false) {
      let idx = 0;
      while (idx < str.length) {
        if (/\s/.test(str[idx])) {
          idx++;
          continue;
        }
        if (str.startsWith('\\frac', idx)) {
          idx += 5;
          const num = readBraced(str, idx);
          const den = readBraced(str, num.next);
          idx = den.next;
          // Inside a MathQuill exponent (^), '/' breaks out of superscript unless parenthesized!
          if (inSup) keys.push('(');
          // Wrap multi-term numerators so MathQuill `/` applies to the full sum/difference instead of only its last term
          const wrapNum = hasTopLevelAddSub(num.content.trim());
          if (wrapNum) keys.push('(');
          walk(num.content, inSup);
          if (wrapNum) keys.push(')');
          keys.push('/');
          walk(den.content, inSup);
          keys.push('ArrowRight');
          if (inSup) keys.push(')');
          continue;
        }
        if (str.startsWith('\\sqrt', idx)) {
          idx += 5;
          idx = skipWs(str, idx);
          if (str[idx] === '[') {
            const closeB = str.indexOf(']', idx);
            if (closeB !== -1) idx = closeB + 1;
          }
          const inner = readBraced(str, idx);
          idx = inner.next;
          keys.push('s', 'q', 'r', 't');
          walk(inner.content, false);
          keys.push('ArrowRight');
          continue;
        }
        if (str[idx] === '^') {
          idx++;
          const exp = readBraced(str, idx);
          idx = exp.next;
          keys.push('^');
          const expTrim = exp.content.trim();
          const needsParens = expTrim.startsWith('-') && !expTrim.includes('\\frac');
          if (needsParens) keys.push('(');
          walk(exp.content, true);
          if (needsParens) keys.push(')');
          keys.push('ArrowRight');
          continue;
        }
        if (str[idx] === '_') {
          idx++;
          const sub = readBraced(str, idx);
          idx = sub.next;
          keys.push('_');
          walk(sub.content, false);
          keys.push('ArrowRight');
          continue;
        }
        if (str[idx] === '\\') {
          let j = idx + 1;
          while (j < str.length && /[a-zA-Z]/.test(str[j])) j++;
          const cmd = str.slice(idx + 1, j);
          if (['pi', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'log', 'theta', 'infty'].includes(cmd)) {
            for (const c of cmd) keys.push(c);
          } else if (cmd === 'le' || cmd === 'leq') {
            keys.push('<', '=');
          } else if (cmd === 'ge' || cmd === 'geq') {
            keys.push('>', '=');
          } else if (cmd === 'ne' || cmd === 'neq') {
            keys.push('!', '=');
          } else if (j === idx + 1 && j < str.length) {
            // Escaped spacing or delimiter like \, \; \: \{ \}
            if (str[j] === '{' || str[j] === '}') keys.push(str[j]);
            j++;
          }
          idx = j;
          continue;
        }
        if (str[idx] === '≤') {
          keys.push('<', '=');
          idx++;
          continue;
        }
        if (str[idx] === '≥') {
          keys.push('>', '=');
          idx++;
          continue;
        }
        if (str[idx] === '≠') {
          keys.push('!', '=');
          idx++;
          continue;
        }
        if (str[idx] !== '{' && str[idx] !== '}') {
          keys.push(str[idx]);
        }
        idx++;
      }
    }

    walk(s, false);
    return keys;
  }

  /**
   * 8. Universal Numerical Derivative Verifier for ANY Multiple-Choice Indefinite Integral
   * Checks F_i'(v) == integrand(v) across 6 test points -> solves u-sub, by-parts, trig, log, exp!
   */
  function solveUniversalRadioIndefiniteIntegral(rawContent, candidates, choices, widgetType) {
    if (widgetType !== 'radio' || !Array.isArray(choices) || choices.length < 2) return null;
    try {
      const pool = [rawContent, ...(candidates || [])].filter(Boolean);
      let spec = null;
      for (const c of pool) {
        const sp = extractIntegralSpec(c);
        if (sp && !sp.isDefinite && sp.integrand) {
          spec = sp;
          break;
        }
      }
      if (!spec) return null;

      const v = spec.variable || 'x';
      const gFn = compileGeneralMathFn(spec.integrand, [v]);
      const testPts = [0.37, 0.73, 1.29, 2.13, 3.07, -0.63];
      const h = 1e-5;

      let bestIdx = -1;
      let bestErr = Infinity;

      for (let idx = 0; idx < choices.length; idx++) {
        const rawCh = stripMarkdownMathDelimiters(choices[idx].content || choices[idx].latex || choices[idx].text || '');
        const cleanedCh = cleanLatex(rawCh)
          .replace(/\+\s*(?:\\text\{\s*C\s*\}|\\mathrm\{\s*C\s*\}|C)\b.*$/i, '')
          .replace(/^[A-Za-z]\s*\(\s*[a-zA-Z]\s*\)\s*=\s*/, '')
          .trim();
        if (!cleanedCh) continue;

        let fFn;
        try {
          fFn = compileGeneralMathFn(cleanedCh, [v]);
        } catch (_) {
          continue;
        }

        let validPts = 0;
        let maxRelErr = 0;
        for (const x of testPts) {
          const gv = gFn({ [v]: x });
          const fp = fFn({ [v]: x + h });
          const fm = fFn({ [v]: x - h });
          if (!Number.isFinite(gv) || !Number.isFinite(fp) || !Number.isFinite(fm)) continue;
          const deriv = (fp - fm) / (2 * h);
          const relErr = Math.abs(deriv - gv) / Math.max(1, Math.abs(gv));
          validPts++;
          if (relErr > maxRelErr) maxRelErr = relErr;
        }

        if (validPts >= 3 && maxRelErr < 1e-3 && maxRelErr < bestErr) {
          bestErr = maxRelErr;
          bestIdx = idx;
        }
      }

      if (bestIdx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: bestIdx,
          steps: [
            `Lấy đạo hàm kiểm chứng từng đáp án F'(${v}) đối chiếu với hàm dưới dấu tích phân (${spec.integrand})`,
            `Đáp án ${String.fromCharCode(65 + bestIdx)} thỏa mãn F'(${v}) = f(${v}) chính xác trên mọi điểm thử!`
          ]
        };
      }
    } catch (_) {}
    return null;
  }

  /**
   * 9. Chapter 1 Asymptotes (Vertical/Horizontal/Oblique) & Dropdown Monotonicity/Extrema
   */
  function solveChapter1AsymptotesAndDropdown(rawContent, choices, widgetType, dropdownOptions) {
    if (!rawContent) return null;
    const lower = rawContent.toLowerCase();

    // A. Asymptotes (tiệm cận đứng / ngang / xiên)
    const isVertAsym = lower.includes('tiệm cận đứng');
    const isHorizAsym = lower.includes('tiệm cận ngang');
    if (isVertAsym || isHorizAsym) {
      const fnM = cleanLatex(rawContent).match(/(?:[fghy]\s*\(\s*x\s*\)|y)\s*=\s*([^\n.,;!?$]+)/);
      if (fnM) {
        try {
          const expr = fnM[1].trim();
          const fn = compileGeneralMathFn(expr, ['x']);

          if (isHorizAsym) {
            const pInf = fn({ x: 1e5 });
            const nInf = fn({ x: -1e5 });
            const vals = [];
            if (Number.isFinite(pInf) && Math.abs(pInf - fn({ x: 2e5 })) < 1e-2) vals.push(pInf);
            if (Number.isFinite(nInf) && Math.abs(nInf - fn({ x: -2e5 })) < 1e-2 && !vals.some((v) => Math.abs(v - nInf) < 1e-2)) {
              vals.push(nInf);
            }
            if (vals.length > 0) {
              if (widgetType === 'radio' && choices.length > 0) {
                const idx = findChoiceIndexByNumber(choices, vals[0], 1e-2);
                if (idx !== -1) {
                  return {
                    ok: true,
                    action: 'radio',
                    choiceIndex: idx,
                    steps: [`Tính giới hạn khi x → ±∞ của f(x) = ${expr}`, `Đường tiệm cận ngang: y = ${Number(vals[0].toFixed(4))}`]
                  };
                }
              } else {
                const sym = numberToExactSymbolic(vals[0], true, 3);
                if (sym) {
                  return {
                    ok: true,
                    action: 'input',
                    latex: sym.latex,
                    plainNumeric: sym.plainNumeric,
                    keystrokes: sym.keystrokes,
                    steps: [`Tiệm cận ngang y = lim_{x→∞} (${expr}) = ${sym.latex}`]
                  };
                }
              }
            }
          }

          if (isVertAsym) {
            // Find x where |f(x)| blows up > 1e4 (denominators or log arguments = 0)
            const poles = [];
            for (let x = -12; x <= 12; x += 0.05) {
              const y1 = fn({ x }), y2 = fn({ x: x + 0.05 });
              if ((Math.abs(y1) > 1e3 || !Number.isFinite(y1)) || (Number.isFinite(y1) && Number.isFinite(y2) && Math.abs(y2 - y1) > 500)) {
                // Refine pole by bisection on 1/f(x)
                let lo = x - 0.05, hi = x + 0.05;
                for (let k = 0; k < 40; k++) {
                  const mid = (lo + hi) / 2;
                  const invL = 1 / fn({ x: lo });
                  const invM = 1 / fn({ x: mid });
                  if (Number.isFinite(invL) && Number.isFinite(invM) && invL * invM <= 0) hi = mid;
                  else lo = mid;
                }
                const cand = (lo + hi) / 2;
                const snapped = Math.abs(cand - Math.round(cand * 12) / 12) < 1e-3 ? Math.round(cand * 12) / 12 : cand;
                if (Math.abs(fn({ x: snapped + 1e-5 })) > 50 || Math.abs(fn({ x: snapped - 1e-5 })) > 50) {
                  if (!poles.some((p) => Math.abs(p - snapped) < 1e-2)) poles.push(snapped);
                }
              }
            }
            if (poles.length > 0) {
              if (widgetType === 'radio' && choices.length > 0) {
                const idx = findChoiceIndexByNumber(choices, poles[0], 1e-2);
                if (idx !== -1) {
                  return {
                    ok: true,
                    action: 'radio',
                    choiceIndex: idx,
                    steps: [`Tìm nghiệm mẫu thức / điểm gián đoạn vô cực của f(x) = ${expr}`, `Tiệm cận đứng tại x = ${poles[0]}`]
                  };
                }
              } else {
                const sym = numberToExactSymbolic(poles[0], true, 3);
                if (sym) {
                  return {
                    ok: true,
                    action: 'input',
                    latex: sym.latex,
                    plainNumeric: sym.plainNumeric,
                    keystrokes: sym.keystrokes,
                    steps: [`Tiệm cận đứng tại x = ${sym.latex}`]
                  };
                }
              }
            }
          }
        } catch (_) {}
      }
    }

    // B. Dropdown monotonicity / extrema / independence
    if (widgetType === 'dropdown' && Array.isArray(dropdownOptions) && dropdownOptions.length >= 2) {
      const fnM = cleanLatex(rawContent).match(/(?:[fghy]\s*'?'\s*\(\s*x\s*\)|[fghy]\s*\(\s*x\s*\)|y)\s*=\s*([^\n.,;!?$]+)/);
      if (fnM) {
        try {
          const isDerivGiven = /['′]\s*\(\s*x\s*\)/.test(fnM[0]);
          const fn = compileGeneralMathFn(fnM[1].trim(), ['x']);
          const intM = cleanLatex(rawContent).match(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/);
          const ptM = cleanLatex(rawContent).match(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/);
          if (intM) {
            const mid = (Number(intM[1]) + Number(intM[2])) / 2;
            const slope = isDerivGiven ? fn({ x: mid }) : (fn({ x: mid + 1e-5 }) - fn({ x: mid - 1e-5 })) / 2e-5;
            const wantInc = slope > 0;
            const optIdx = dropdownOptions.findIndex((o) =>
              wantInc ? /đồng biến|tăng|increasing/i.test(o) : /nghịch biến|giảm|decreasing/i.test(o)
            );
            if (optIdx !== -1) {
              return {
                ok: true,
                action: 'dropdown',
                optionIndex: optIdx,
                optionText: dropdownOptions[optIdx],
                steps: [`Tại x = ${mid}: f'(${mid}) = ${Number(slope.toFixed(4))} ${wantInc ? '> 0 → Đồng biến' : '< 0 → Nghịch biến'}`]
              };
            }
          } else if (ptM) {
            const c = Number(ptM[1]);
            const sL = isDerivGiven ? fn({ x: c - 1e-3 }) : (fn({ x: c - 5e-4 }) - fn({ x: c - 1.5e-3 })) / 1e-3;
            const sR = isDerivGiven ? fn({ x: c + 1e-3 }) : (fn({ x: c + 1.5e-3 }) - fn({ x: c + 5e-4 })) / 1e-3;
            let pat = /không phải/i;
            if (sL > 0 && sR < 0) pat = /cực đại|maximum/i;
            else if (sL < 0 && sR > 0) pat = /cực tiểu|minimum/i;
            const optIdx = dropdownOptions.findIndex((o) => pat.test(o));
            if (optIdx !== -1) {
              return {
                ok: true,
                action: 'dropdown',
                optionIndex: optIdx,
                optionText: dropdownOptions[optIdx],
                steps: [`Xét dấu f'(x) qua x = ${c}: trái=${sL > 0 ? '+' : '-'}, phải=${sR > 0 ? '+' : '-'} → ${dropdownOptions[optIdx]}`]
              };
            }
          }
        } catch (_) {}
      }
    }
    return null;
  }

  /**
   * 10. Chapter 1 Pure Graph Alt-Text Analyzer (when no formula f(x) is given, only SVG alt description!)
   */
  function solveChapter1FromGraphAlt(rawContent, graphAlts, choices, multipleSelect, widgetType) {
    if (!Array.isArray(graphAlts) || graphAlts.length === 0) return null;
    const alt = graphAlts.join(' ').replace(/\s+/g, ' ');
    const lowerQ = String(rawContent || '').toLowerCase();
    const lowerAlt = alt.toLowerCase();
    if (alt.length < 20) return null;

    // Detect unbounded arrows in alt text ("mũi tên hướng lên", "vô cùng", "increases without bound")
    const goesPosInf = /hướng lên|tăng mãi|về dương vô cùng|dương vô cực|increases without bound|upward/i.test(lowerAlt);
    const goesNegInf = /hướng xuống|giảm mãi|về âm vô cùng|âm vô cực|decreases without bound|downward/i.test(lowerAlt);

    const wantMax = /giá trị lớn nhất|cực đại tuyệt đối|maximum/i.test(lowerQ);
    const wantMin = /giá trị nhỏ nhất|cực tiểu tuyệt đối|minimum/i.test(lowerQ);

    if (widgetType === 'radio' && choices.length >= 2) {
      if (wantMax && goesPosInf && !/trên đoạn/i.test(lowerQ)) {
        const idx = choices.findIndex((c) => /không có|không tồn tại|no absolute maximum/i.test(c.text || c.content || ''));
        if (idx !== -1) {
          return { ok: true, action: 'radio', choiceIndex: idx, steps: ['Đồ thị hướng lên +∞ → Không có giá trị lớn nhất'] };
        }
      }
      if (wantMin && goesNegInf && !/trên đoạn/i.test(lowerQ)) {
        const idx = choices.findIndex((c) => /không có|không tồn tại|no absolute minimum/i.test(c.text || c.content || ''));
        if (idx !== -1) {
          return { ok: true, action: 'radio', choiceIndex: idx, steps: ['Đồ thị hướng xuống -∞ → Không có giá trị nhỏ nhất'] };
        }
      }

      // Extract explicit coordinates (x, y) or (x; y) from alt text
      const pts = Array.from(alt.matchAll(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/g)).map((m) => ({
        x: Number(m[1].replace(',', '.')),
        y: Number(m[2].replace(',', '.'))
      }));
      if (pts.length >= 2 && (wantMax || wantMin)) {
        const sorted = [...pts].sort((a, b) => (wantMax ? b.y - a.y : a.y - b.y));
        const best = sorted[0];
        const askX = /tại\s*(?:giá trị nào của\s*)?x|hoành độ/i.test(lowerQ);
        const targetVal = askX ? best.x : best.y;
        const idx = findChoiceIndexByNumber(choices, targetVal, 1e-2);
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [`Từ mô tả đồ thị, điểm ${wantMax ? 'cao nhất' : 'thấp nhất'} là (${best.x}; ${best.y}) → ${targetVal}`]
          };
        }
      }
    }
    return null;
  }

  /**
   * 11. Chapter 2 3D Coordinates & Vectors (Oxyz)
   */
  function solveChapter2Oxyz(rawContent, choices, widgetType) {
    if (!rawContent) return null;
    const lower = rawContent.toLowerCase();
    if (!/oxyz|tọa độ|vectơ|vector|hình chiếu|trung điểm/i.test(lower)) return null;

    const pts3d = Array.from(
      cleanLatex(rawContent).matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)
    ).map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);

    if (pts3d.length === 1 && /độ dài|mô-đun|magnitude|\|[^|]+\|/i.test(lower)) {
      const [x, y, z] = pts3d[0];
      const mag = Math.sqrt(x * x + y * y + z * z);
      return buildAreaOrVolumeResult(mag, choices, widgetType, rawContent, [`Độ dài vectơ = √(${x * x + y * y + z * z})`]);
    }
    if (pts3d.length === 2 && /tích vô hướng|dot product/i.test(lower)) {
      const dot = pts3d[0][0] * pts3d[1][0] + pts3d[0][1] * pts3d[1][1] + pts3d[0][2] * pts3d[1][2];
      return buildAreaOrVolumeResult(dot, choices, widgetType, rawContent, [`Tích vô hướng = ${dot}`]);
    }
    if (pts3d.length === 2 && /độ dài|khoảng cách/i.test(lower)) {
      const dx = pts3d[1][0] - pts3d[0][0], dy = pts3d[1][1] - pts3d[0][1], dz = pts3d[1][2] - pts3d[0][2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      return buildAreaOrVolumeResult(dist, choices, widgetType, rawContent, [`Khoảng cách = √(${dx * dx + dy * dy + dz * dz})`]);
    }
    return null;
  }

  /**
   * Piecewise Definite Integral Solver — extracts exact branch breakpoints so Gauss-Legendre
   * integrates each smooth branch to ~1e-15 accuracy (including 2 or 3+ branches & reversed bounds!).
   */
  function solvePiecewiseIntegral(rawContent, choices, widgetType) {
    try {
      const casesMatch = rawContent.match(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/);
      if (!casesMatch) return null;
      const rows = casesMatch[1].split(/\\\\/).map((r) => r.trim()).filter(Boolean);
      const branches = [];
      const breakpoints = [];

      for (const row of rows) {
        const parts = row.split('&');
        if (parts.length < 2) continue;
        const expr = parts[0]
          .replace(/,\s*$/, '')
          .replace(/\\(sin|cos|tan)\s+\\pi\s*([xt])\b/g, '\\$1(\\pi $2)')
          .trim();
        const cond = cleanLatex(parts.slice(1).join(' '))
          .replace(/\\text\s*\{[^}]*\}/g, ' ')
          .replace(/\\lt(?![a-zA-Z])/g, '<')
          .replace(/\\gt(?![a-zA-Z])/g, '>')
          .replace(/~/g, ' ')
          .replace(/\{\s*([+-]?[0-9.\\pi/frac()]+)\s*\}/g, '$1');
        const fn = compileGeneralMathFn(expr, ['x', 't']);

        let testFn = () => true;
        const twoSided = cond.match(/([+-]?[0-9.\\pi/frac{}()]+)\s*(?:<|\\le[q]?)\s*[xt]\s*(?:<|\\le[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/);
        const lessM = cond.match(/[xt]\s*(?:<|\\le[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/);
        const greaterM = cond.match(/[xt]\s*(?:>|\\ge[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/);
        if (twoSided) {
          const lo = evalConstantLatex(twoSided[1]), hi = evalConstantLatex(twoSided[2]);
          breakpoints.push(lo, hi);
          testFn = (x) => x > lo && x < hi;
        } else if (lessM) {
          const c = evalConstantLatex(lessM[1]);
          breakpoints.push(c);
          testFn = (x) => x < c;
        } else if (greaterM) {
          const c = evalConstantLatex(greaterM[1]);
          breakpoints.push(c);
          testFn = (x) => x > c;
        }
        breakpoints.push(...extractAbsBreakpoints(expr, 'x', -30, 30));
        branches.push({ testFn, fn: (x) => fn({ x, t: x }) });
      }

      // Search for \int_{a}^{b} anywhere outside \begin{cases}...\end{cases} (both BEFORE and AFTER!)
      const withoutCases = rawContent.replace(/\\begin\{cases\}[\s\S]*?\\end\{cases\}/, ' ');
      const intSpec = extractIntegralSpec(withoutCases);
      if (!intSpec || !intSpec.isDefinite || branches.length === 0) return null;
      const a = evalConstantLatex(intSpec.lowerBound);
      const b = evalConstantLatex(intSpec.upperBound);

      // Gauss-Legendre interior nodes never land on endpoints, so strict > / < matches interior of every subinterval!
      const pwFn = (x) => {
        for (const br of branches) {
          if (br.testFn(x)) return br.fn(x);
        }
        return branches[branches.length - 1].fn(x);
      };

      const val = piecewiseSmoothIntegrate(pwFn, a, b, breakpoints, 40);
      return buildAreaOrVolumeResult(val, choices, widgetType, rawContent, [
        `Tách tích phân từ ${intSpec.lowerBound} đến ${intSpec.upperBound} tại các điểm phân nhánh {${Array.from(new Set(breakpoints)).join('; ')}}`,
        `Tổng tích phân từng khoảng = ${Number(val.toFixed(5))}`
      ]);
    } catch (_) {
      return null;
    }
  }

  function solveQuestionCandidates(candidates, options = {}) {
    return solveFullQuestion({
      candidates,
      hasPlusCOutside: options.hasPlusCOutside
    });
  }

  const KAVSolver = {
    Frac,
    floatToFrac,
    roundFracHalfUp,
    cleanLatex,
    latexToKeystrokes,
    compileGeneralMathFn,
    numericIntegrate,
    piecewiseSmoothIntegrate,
    solveIntegralLatex,
    solveQuestionCandidates,
    solveFullQuestion,
    doesChoiceMatchAntiderivative,
    evalChoiceAsNumber
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVSolver;
  }
  root.KAVSolver = KAVSolver;
})(typeof globalThis !== 'undefined' ? globalThis : window);
