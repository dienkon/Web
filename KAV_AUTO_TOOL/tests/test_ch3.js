/**
 * KAV Auto Study - Exhaustive Chapter 3 Test Suite (Nguyên hàm và Tích phân - Toán lớp 12)
 * Covers all 16 Practice Exercises + Quiz 1 + Quiz 2 + Unit Test in Khan Academy Vietnam.
 *
 * Run: node tests/test_ch3.js
 */
'use strict';

const KAVCurriculum = require('../src/curriculum.js');
const KAVSolver = require('../src/solver.js');

// ============================================================================
// Independent Mathematical Verification Helpers
// ============================================================================

/**
 * Evaluates a solver output LaTeX expression at variable assignments `env` (or as a constant).
 */
function evalLatexExpr(latexStr, env = {}) {
  if (typeof latexStr !== 'string' || !latexStr.trim()) return NaN;
  const cleaned = latexStr
    .replace(/^\$+/, '')
    .replace(/\$+$/, '')
    .trim();
  const vars = Object.keys(env);
  const fn = KAVSolver.compileGeneralMathFn(cleaned, vars);
  return fn(env);
}

/**
 * Checks that `actualLatex` is a valid symbolic antiderivative of `expectedAntiderivFn(v)`
 * (i.e. F_actual(v) - F_expected(v) is constant across sample points) and respects `+ C`.
 */
function verifyAntiderivativeResult(res, {
  variable = 'x',
  expectedFn,
  hasPlusCOutside = true,
  samplePoints = [1.23, 2.19, 3.47],
  forbidDecimalApprox = true,
  expectedExactLatex = null
}) {
  if (!res || !res.ok) {
    return { pass: false, reason: `Solver returned ok=false (${res?.reason || 'null'})` };
  }
  if (res.action !== 'input') {
    return { pass: false, reason: `Expected action="input", got "${res.action}"` };
  }
  if (typeof res.latex !== 'string' || !res.latex.trim()) {
    return { pass: false, reason: 'Empty res.latex' };
  }
  if (!Array.isArray(res.keystrokes) || res.keystrokes.length === 0) {
    return { pass: false, reason: 'Missing or empty res.keystrokes' };
  }
  if (!Array.isArray(res.steps) || res.steps.length === 0) {
    return { pass: false, reason: 'Missing Vietnamese steps' };
  }

  const hasTrailingC = /[+-]\s*C\s*$/i.test(res.latex) || /^\s*C\s*$/i.test(res.latex);
  if (hasPlusCOutside && hasTrailingC) {
    return { pass: false, reason: `hasPlusCOutside=true but latex included +C: "${res.latex}"` };
  }
  if (!hasPlusCOutside && !hasTrailingC) {
    return { pass: false, reason: `hasPlusCOutside=false but latex omitted +C: "${res.latex}"` };
  }

  if (forbidDecimalApprox && /\d+\.\d+/.test(res.latex)) {
    return { pass: false, reason: `Expected exact symbolic coefficients, found decimal in "${res.latex}"` };
  }

  if (expectedExactLatex && res.latex.replace(/\s+/g, '') !== expectedExactLatex.replace(/\s+/g, '')) {
    // Still check mathematical equivalence first so we give clear diagnostics
    let stripped = res.latex.replace(/[+-]\s*C\s*$/i, '').trim();
    try {
      const diffs = samplePoints.map((v) => evalLatexExpr(stripped, { [variable]: v }) - expectedFn(v));
      if (diffs.some((d) => !Number.isFinite(d)) || Math.max(...diffs) - Math.min(...diffs) > 1e-6) {
        return {
          pass: false,
          reason: `Wrong antiderivative: got "${res.latex}", expected "${expectedExactLatex}"`
        };
      }
    } catch (err) {
      return { pass: false, reason: `Failed to parse res.latex "${res.latex}": ${err.message}` };
    }
  }

  const exprNoC = res.latex.replace(/[+-]\s*C\s*$/i, '').trim() || '0';
  let diffs;
  try {
    diffs = samplePoints.map((v) => evalLatexExpr(exprNoC, { [variable]: v }) - expectedFn(v));
  } catch (err) {
    return { pass: false, reason: `Unparseable antiderivative "${res.latex}": ${err.message}` };
  }

  if (diffs.some((d) => !Number.isFinite(d))) {
    return { pass: false, reason: `Antiderivative "${res.latex}" evaluated to NaN/Inf on [${samplePoints.join(', ')}]` };
  }
  const spread = Math.max(...diffs) - Math.min(...diffs);
  if (spread > 1e-6) {
    return {
      pass: false,
      reason: `F(v) - F_expected(v) not constant (spread=${spread.toExponential(3)}) for "${res.latex}"`
    };
  }
  return { pass: true };
}

/**
 * Checks an exact numeric/symbolic scalar input answer (definite integral, IVP, piecewise, area, volume).
 * Tight tolerance (1e-7) ensures rounded 3-decimal fallbacks fail when exact symbolic answers are required.
 */
function verifyExactScalarInput(res, expectedVal, { tol = 1e-7, forbidDecimal = true } = {}) {
  if (!res || !res.ok) {
    return { pass: false, reason: `Solver returned ok=false (${res?.reason || 'null'})` };
  }
  if (res.action !== 'input') {
    return { pass: false, reason: `Expected action="input", got "${res.action}"` };
  }
  if (typeof res.latex !== 'string' || !res.latex.trim()) {
    return { pass: false, reason: 'Empty res.latex' };
  }
  if (!Array.isArray(res.keystrokes) || res.keystrokes.length === 0) {
    return { pass: false, reason: 'Missing res.keystrokes' };
  }
  if (forbidDecimal && /\d+\.\d+/.test(res.latex)) {
    return {
      pass: false,
      reason: `Expected exact symbolic/fraction answer, but got decimal "${res.latex}" (target=${expectedVal})`
    };
  }

  let actualVal;
  try {
    actualVal = evalLatexExpr(res.latex, {});
  } catch (err) {
    return { pass: false, reason: `Cannot evaluate scalar latex "${res.latex}" (maybe contains free variable?): ${err.message}` };
  }

  if (!Number.isFinite(actualVal)) {
    return { pass: false, reason: `Scalar latex "${res.latex}" evaluated to ${actualVal}` };
  }
  const err = Math.abs(actualVal - expectedVal);
  if (err > tol) {
    return {
      pass: false,
      reason: `Value mismatch: got "${res.latex}" (${actualVal}), expected ${expectedVal} (err=${err.toExponential(3)})`
    };
  }
  return { pass: true };
}

/**
 * Checks a rounded decimal answer (e.g. "Làm tròn đến chữ số thập phân thứ ba").
 */
function verifyRoundedDecimalInput(res, expectedVal, decimals = 3) {
  if (!res || !res.ok) {
    return { pass: false, reason: `Solver returned ok=false (${res?.reason || 'null'})` };
  }
  if (res.action !== 'input') {
    return { pass: false, reason: `Expected action="input", got "${res.action}"` };
  }
  const expectedRounded = Number(expectedVal.toFixed(decimals));
  const rawStr = String(res.plainNumeric ?? res.latex ?? '').trim();
  const actualNum = Number(rawStr);
  if (!Number.isFinite(actualNum) || Math.abs(actualNum - expectedRounded) > 1e-9) {
    return {
      pass: false,
      reason: `Rounded (${decimals} dec) mismatch: got "${rawStr}" (latex="${res.latex}"), expected "${expectedRounded}"`
    };
  }
  return { pass: true };
}

/**
 * Checks a radio single-choice selection.
 */
function verifyRadioResult(res, expectedChoiceIndex) {
  if (!res || !res.ok) {
    return { pass: false, reason: `Solver returned ok=false (${res?.reason || 'null'})` };
  }
  if (res.action !== 'radio') {
    return { pass: false, reason: `Expected action="radio", got "${res.action}"` };
  }
  if (res.choiceIndex !== expectedChoiceIndex) {
    return {
      pass: false,
      reason: `Wrong choiceIndex: got ${res.choiceIndex}, expected ${expectedChoiceIndex}`
    };
  }
  return { pass: true };
}

function makeChoices(list) {
  return list.map((content, index) => ({ index, content, latex: content, text: content }));
}

// ============================================================================
// Test Runner Harness
// ============================================================================

const results = [];

function addTest(group, slug, name, runFn) {
  results.push({ group, slug, name, runFn });
}

// ----------------------------------------------------------------------------
// 0. Curriculum Integrity Check for Chương 3 (16 exercises + 2 quizzes + 1 test)
// ----------------------------------------------------------------------------
addTest('0. Curriculum', 'curriculum-ch3', 'Chương 3 has exact 16 exercises, 2 quizzes, and 1 unit test', () => {
  const ch3Mastery = KAVCurriculum.getPlaylistForScope('chapter_3');
  const ex = ch3Mastery.filter((x) => x.kind === 'e');
  const qz = ch3Mastery.filter((x) => x.kind === 'quiz');
  const ts = ch3Mastery.filter((x) => x.kind === 'test');
  if (ex.length !== 16 || qz.length !== 2 || ts.length !== 1) {
    return {
      pass: false,
      reason: `Expected 16e + 2quiz + 1test, got ${ex.length}e + ${qz.length}quiz + ${ts.length}test`
    };
  }
  return { pass: true };
});

// ----------------------------------------------------------------------------
// 1. intro-to-integration (Quy tắc tính nguyên hàm của hàm số lũy thừa)
// ----------------------------------------------------------------------------
addTest('1. intro-to-integration', 'intro-to-integration', '\\int x^4 dx = (with +C outside)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm nguyên hàm:\n\n$\\displaystyle \\int x^4\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'intro-to-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (x ** 5) / 5,
    hasPlusCOutside: true
  });
});

addTest('1. intro-to-integration', 'intro-to-integration', '\\int t^{12} dt = (variable t, high power)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int t^{12}\\,dt = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'intro-to-integration');
  return verifyAntiderivativeResult(res, {
    variable: 't',
    expectedFn: (t) => (t ** 13) / 13,
    hasPlusCOutside: true,
    samplePoints: [0.8, 1.1, 1.35]
  });
});

addTest('1. intro-to-integration', 'intro-to-integration', '\\int 8x^3 dx (without +C outside -> must append +C)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm nguyên hàm bất định:\n\n$\\displaystyle \\int 8x^3\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression',
    hasPlusCOutside: false
  }, 'intro-to-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 2 * (x ** 4),
    hasPlusCOutside: false
  });
});

addTest('1. intro-to-integration', 'intro-to-integration', '\\int 7 dx = (constant integrand)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int 7\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'intro-to-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 7 * x,
    hasPlusCOutside: true
  });
});

addTest('1. intro-to-integration', 'intro-to-integration', '\\int dx = (bare differential)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'intro-to-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => x,
    hasPlusCOutside: true
  });
});

addTest('1. intro-to-integration', 'intro-to-integration', 'Radio choice for \\int u^6 du', () => {
  const choices = makeChoices([
    '$6u^5 + C$',
    '$\\dfrac{u^7}{7} + C$',
    '$7u^7 + C$',
    '$\\dfrac{u^6}{6} + C$'
  ]);
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm $\\displaystyle \\int u^6\\,du$.\n\n[[☃ radio 1]]',
    widgetType: 'radio',
    choices
  }, 'intro-to-integration');
  return verifyRadioResult(res, 1);
});

// ----------------------------------------------------------------------------
// 2. basic-integration (Số mũ âm và số mũ hữu tỉ / căn thức)
// ----------------------------------------------------------------------------
addTest('2. basic-integration', 'basic-integration', '\\int x^{\\frac{1}{4}} dx = \\frac{4}{5}x^{\\frac{5}{4}}', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int x^{\\frac{1}{4}}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (4 / 5) * Math.pow(x, 5 / 4),
    hasPlusCOutside: true,
    expectedExactLatex: '\\frac{4}{5}x^{\\frac{5}{4}}'
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int x^{1/4} dx = (slash fraction in exponent)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\int x^{1/4}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (4 / 5) * Math.pow(x, 5 / 4),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int x^{-5} dx = (negative integer exponent)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int x^{-5}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => -1 / (4 * Math.pow(x, 4)),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int x^{-\\frac{2}{3}} dx = (negative fractional exponent > -1)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int x^{-\\frac{2}{3}}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 3 * Math.pow(x, 1 / 3),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int \\sqrt[4]{x^3} dx = (nth root of power)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\sqrt[4]{x^3}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (4 / 7) * Math.pow(x, 7 / 4),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int \\frac{3}{\\sqrt[3]{x^2}} dx = (radical in denominator)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{3}{\\sqrt[3]{x^2}}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 9 * Math.pow(x, 1 / 3),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int \\frac{dx}{\\sqrt{x}} = (dx in numerator of fraction)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{dx}{\\sqrt{x}} = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 2 * Math.sqrt(x),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', '\\int \\frac{5}{\\sqrt[5]{t^8}} dt = (negative fractional exponent < -1)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{5}{\\sqrt[5]{t^8}}\\,dt = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'basic-integration');
  return verifyAntiderivativeResult(res, {
    variable: 't',
    expectedFn: (t) => (-25 / 3) * Math.pow(t, -3 / 5),
    hasPlusCOutside: true
  });
});

addTest('2. basic-integration', 'basic-integration', 'Radio choice with radical form for \\int \\sqrt[3]{x^4} dx', () => {
  const choices = makeChoices([
    '$\\dfrac{4}{3}\\sqrt[3]{x} + C$',
    '$\\dfrac{3}{7}x\\sqrt[3]{x^4} + C$',
    '$\\dfrac{3}{7}\\sqrt[3]{x^7} + C$',
    '$\\dfrac{7}{3}x^{\\frac{7}{3}} + C$'
  ]);
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm $\\displaystyle \\int \\sqrt[3]{x^4}\\,dx$.\n\n[[☃ radio 1]]',
    widgetType: 'radio',
    choices
  }, 'basic-integration');
  return verifyRadioResult(res, 2);
});

// ----------------------------------------------------------------------------
// 3. integrating-sin-cos (Tính nguyên hàm của hàm số sin & cos)
// ----------------------------------------------------------------------------
addTest('3. integrating-sin-cos', 'integrating-sin-cos', '\\int (-4\\sin x + 7\\cos x) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int (-4\\sin x + 7\\cos x)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integrating-sin-cos');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 4 * Math.cos(x) + 7 * Math.sin(x),
    hasPlusCOutside: true
  });
});

addTest('3. integrating-sin-cos', 'integrating-sin-cos', '\\int \\frac{1}{2}\\cos(x) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{1}{2}\\cos(x)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integrating-sin-cos');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 0.5 * Math.sin(x),
    hasPlusCOutside: true
  });
});

addTest('3. integrating-sin-cos', 'integrating-sin-cos', '\\int \\frac{\\sin x}{3} dx (sin in numerator of fraction)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{\\sin x}{3}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integrating-sin-cos');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (-1 / 3) * Math.cos(x),
    hasPlusCOutside: true
  });
});

addTest('3. integrating-sin-cos', 'integrating-sin-cos', '\\int (-\\frac{3\\cos x}{5} + \\frac{2\\sin(x)}{7}) dx (both trig in fraction numerators)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\left(-\\frac{3\\cos x}{5} + \\frac{2\\sin(x)}{7}\\right)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integrating-sin-cos');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (-3 / 5) * Math.sin(x) - (2 / 7) * Math.cos(x),
    hasPlusCOutside: true
  });
});

addTest('3. integrating-sin-cos', 'integrating-sin-cos', '\\int \\frac{3\\sin x - 5\\cos x}{2} dx (combined single fraction with sin & cos)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{3\\sin x - 5\\cos x}{2}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integrating-sin-cos');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (-3 / 2) * Math.cos(x) - (5 / 2) * Math.sin(x),
    hasPlusCOutside: true
  });
});

addTest('3. integrating-sin-cos', 'integrating-sin-cos', 'Radio choice for \\int (-2\\cos t - 5\\sin t) dt', () => {
  const choices = makeChoices([
    '$-2\\sin t - 5\\cos t + C$',
    '$2\\sin t + 5\\cos t + C$',
    '$-2\\sin t + 5\\cos t + C$',
    '$2\\cos t - 5\\sin t + C$'
  ]);
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm nguyên hàm $\\displaystyle \\int (-2\\cos t - 5\\sin t)\\,dt$.\n\n[[☃ radio 1]]',
    widgetType: 'radio',
    choices
  }, 'integrating-sin-cos');
  return verifyRadioResult(res, 2);
});

// ----------------------------------------------------------------------------
// 4. integration (Tính nguyên hàm lũy thừa: tổng, tích với một số, khai triển, chia đơn thức)
// ----------------------------------------------------------------------------
addTest('4. integration', 'integration', 'Multi-term polynomial \\int (6x^5 - 4x^3 + 2x - 9) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int (6x^5 - 4x^3 + 2x - 9)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => x ** 6 - x ** 4 + x ** 2 - 9 * x,
    hasPlusCOutside: true
  });
});

addTest('4. integration', 'integration', 'Expanded product \\int (2x + 1)(x - 3) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int (2x + 1)(x - 3)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (2 / 3) * (x ** 3) - (5 / 2) * (x ** 2) - 3 * x,
    hasPlusCOutside: true
  });
});

addTest('4. integration', 'integration', 'Product with square \\int x^2(3x - 4)^2 dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int x^2(3x - 4)^2\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (9 / 5) * (x ** 5) - 6 * (x ** 4) + (16 / 3) * (x ** 3),
    hasPlusCOutside: true
  });
});

addTest('4. integration', 'integration', 'Polynomial quotient \\int \\frac{x^4 - 3x^2 + 1}{x^2} dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{x^4 - 3x^2 + 1}{x^2}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (x ** 3) / 3 - 3 * x - 1 / x,
    hasPlusCOutside: true
  });
});

addTest('4. integration', 'integration', 'Radical quotient \\int \\frac{4x^3 - 6\\sqrt{x} + 2}{\\sqrt{x}} dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{4x^3 - 6\\sqrt{x} + 2}{\\sqrt{x}}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (8 / 7) * Math.pow(x, 7 / 2) - 6 * x + 4 * Math.sqrt(x),
    hasPlusCOutside: true
  });
});

addTest('4. integration', 'integration', 'Three-factor product \\int (x + 2)(x - 2)(x + 1) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int (x + 2)(x - 2)(x + 1)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'integration');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => (x ** 4) / 4 + (x ** 3) / 3 - 2 * (x ** 2) - 4 * x,
    hasPlusCOutside: true
  });
});

// ----------------------------------------------------------------------------
// 5. indefinite-integrals-of-e-x-1-x (Nguyên hàm: e^x & 1/x)
// ----------------------------------------------------------------------------
addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int (4e^x - \\frac{7}{x}) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\left(4e^x - \\frac{7}{x}\\right)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 4 * Math.exp(x) - 7 * Math.log(Math.abs(x)),
    hasPlusCOutside: true,
    samplePoints: [-2.3, -1.1, 1.4, 2.7] // checks |x| inside ln!
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int \\frac{2 + 5x e^x}{x} dx (combined fraction over x)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{2 + 5xe^x}{x}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 2 * Math.log(Math.abs(x)) + 5 * Math.exp(x),
    hasPlusCOutside: true
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int \\frac{2}{e^x} dx (e^x in denominator)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{2}{e^x}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => -2 * Math.exp(-x),
    hasPlusCOutside: true
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int \\frac{3e^x - 4}{e^x} dx (quotient by e^x)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{3e^x - 4}{e^x}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 3 * x + 4 * Math.exp(-x),
    hasPlusCOutside: true
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int (\\frac{e^x}{3} + \\frac{1}{4x}) dx (e^x in fraction numerator)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\left(\\frac{e^x}{3} + \\frac{1}{4x}\\right)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => Math.exp(x) / 3 + 0.25 * Math.log(Math.abs(x)),
    hasPlusCOutside: true
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int \\frac{x^2 + 3x - 5}{x} dx (polynomial quotient yielding ln|x|)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{x^2 + 3x - 5}{x}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 0.5 * (x ** 2) + 3 * x - 5 * Math.log(Math.abs(x)),
    hasPlusCOutside: true
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', '\\int \\frac{4x^2 e^x - 3x}{x^2} dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\frac{4x^2 e^x - 3x}{x^2}\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 4 * Math.exp(x) - 3 * Math.log(Math.abs(x)),
    hasPlusCOutside: true
  });
});

addTest('5. indefinite-integrals-of-e-x-1-x', 'indefinite-integrals-of-e-x-1-x', 'Radio choice for \\int (-3e^x + \\frac{5}{x}) dx', () => {
  const choices = makeChoices([
    '$-3e^x - \\dfrac{5}{x^2} + C$',
    '$-3e^x + 5\\ln|x| + C$',
    '$3e^x + 5\\ln|x| + C$',
    '$-\\dfrac{3}{x}e^x + 5\\ln|x| + C$'
  ]);
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm $\\displaystyle \\int \\left(-3e^x + \\frac{5}{x}\\right)\\,dx$.\n\n[[☃ radio 1]]',
    widgetType: 'radio',
    choices
  }, 'indefinite-integrals-of-e-x-1-x');
  return verifyRadioResult(res, 1);
});

// ----------------------------------------------------------------------------
// 6. indefinite-integrals (IVP: f'(x) = ... và f(x0) = y0 -> tính f(x1) hoặc f(x))
// ----------------------------------------------------------------------------
addTest('6. indefinite-integrals', 'indefinite-integrals', 'Polynomial IVP: f\'(x) = 12x^2 - 6x + 2, f(-1) = 3 -> f(2) = 36', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\\,^{\\prime}(x) = 12x^2 - 6x + 2$ và $f(-1) = 3$.\n\n$f(2) = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  return verifyExactScalarInput(res, 36);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'Trig IVP: f\'(x) = 4\\cos(x) - 2\\sin(x), f(0) = 5 -> f(\\pi/2) = 7', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = 4\\cos(x) - 2\\sin(x)$ và $f(0) = 5$.\n\n$f\\left(\\dfrac{\\pi}{2}\\right) = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  return verifyExactScalarInput(res, 7);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'Trig IVP without "=" after target: Tìm giá trị của g(\\pi)', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Biết $g\'(x) = 3\\sin(x) - 2\\cos(x)$ và $g(0) = 4$. Tìm giá trị của $g(\\pi)$.\n\n[[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  // G(x) = -3 cos x - 2 sin x + C; G(0) = -3 + C = 4 => C = 7; G(pi) = 3 + 0 + 7 = 10
  return verifyExactScalarInput(res, 10);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'Exp IVP (rational at ln 4): f\'(x) = 3e^x, f(0) = 8 -> f(\\ln 4) = 17', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = 3e^x$ và $f(0) = 8$.\n\n$f(\\ln 4) = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  return verifyExactScalarInput(res, 17);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'Exp IVP yielding exact symbolic expression 2e + 5', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = 2e^x + 4x$ và $f(0) = 5$.\n\n$f(1) = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'indefinite-integrals');
  // F(x) = 2e^x + 2x^2 + C; F(0) = 2 + C = 5 => C = 3; F(1) = 2e + 2 + 3 = 2e + 5
  return verifyExactScalarInput(res, 2 * Math.E + 5);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', '1/x IVP (x > 0): f\'(x) = 6/x, f(1) = 4 -> f(e^2) = 16', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = \\dfrac{6}{x}$ với $x > 0$ và $f(1) = 4$.\n\n$f(e^2) = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  return verifyExactScalarInput(res, 16);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', '1/x IVP on negative domain (x < 0): f\'(x) = 4/x, f(-1) = 5 -> f(-e) = 9', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = \\dfrac{4}{x}$ với $x < 0$ và $f(-1) = 5$.\n\n$f(-e) = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  return verifyExactScalarInput(res, 9);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'Radical IVP: f\'(x) = 3\\sqrt{x} - 2/\\sqrt{x}, f(4) = 15 -> f(9) = 49', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = 3\\sqrt{x} - \\dfrac{2}{\\sqrt{x}}$ và $f(4) = 15$.\n\n$f(9) = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'indefinite-integrals');
  return verifyExactScalarInput(res, 49);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'IVP Radio choice with symbolic y0 = 2e + 3: find f(2)', () => {
  // f'(x) = 2e^x - 2x, f(1) = 2e + 3 => F(x) = 2e^x - x^2 + C => 2e - 1 + C = 2e + 3 => C = 4 => f(2) = 2e^2 - 4 + 4 = 2e^2
  const choices = makeChoices([
    '$2e^2 - 4$',
    '$2e^2$',
    '$2e^2 + 4$',
    '$e^2 + 3$'
  ]);
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = 2e^x - 2x$ và $f(1) = 2e + 3$. Giá trị của $f(2)$ bằng bao nhiêu?\n\n[[☃ radio 1]]',
    widgetType: 'radio',
    choices
  }, 'indefinite-integrals');
  return verifyRadioResult(res, 1);
});

addTest('6. indefinite-integrals', 'indefinite-integrals', 'IVP asking for full function formula f(x) = 2x^3 - 2x^2 + x + 6', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Tìm hàm số $f(x)$ biết $f\'(x) = 6x^2 - 4x + 1$ và $f(1) = 7$.\n\n$f(x) = $ [[☃ expression 1]]',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, 'indefinite-integrals');
  if (!res || !res.ok || res.action !== 'input') {
    return { pass: false, reason: `Expected input result, got ${JSON.stringify(res)}` };
  }
  try {
    for (const x of [-1, 0, 1, 2.5]) {
      const actual = evalLatexExpr(res.latex, { x });
      const expected = 2 * (x ** 3) - 2 * (x ** 2) + x + 6;
      if (Math.abs(actual - expected) > 1e-6) {
        return { pass: false, reason: `At x=${x}, got ${actual}, expected ${expected} (latex="${res.latex}")` };
      }
    }
    return { pass: true };
  } catch (err) {
    return { pass: false, reason: `Invalid f(x) expression "${res.latex}": ${err.message}` };
  }
});

// ----------------------------------------------------------------------------
// 7. evaluating-definite-integrals (Tính tích phân của một số hàm số thường gặp)
// ----------------------------------------------------------------------------
addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Polynomial definite integral \\int_{-1}^{2} (3x^2 - 4x + 5) dx = 18', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{-1}^{2} (3x^2 - 4x + 5)\\,dx = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 18);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Negative power \\int_{1}^{3} \\frac{6}{x^3} dx = 8/3', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{1}^{3} \\frac{6}{x^3}\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 8 / 3);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Radical touching x=0 endpoint \\int_{0}^{4} \\sqrt{x} dx = 16/3', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{4} \\sqrt{x}\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 16 / 3);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Fractional power touching x=0 \\int_{0}^{1} x^{\\frac{1}{4}} dx = 4/5', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{1} x^{\\frac{1}{4}}\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 4 / 5);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Cube root crossing x=0 \\int_{-8}^{1} \\sqrt[3]{x} dx = -45/4', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{-8}^{1} \\sqrt[3]{x}\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, -45 / 4);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Trig definite integral \\int_{0}^{\\pi/2} (4\\sin x + 2\\cos x) dx = 6', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{\\frac{\\pi}{2}} (4\\sin x + 2\\cos x)\\,dx = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 6);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Trig definite integral yielding \\sqrt{3}: \\int_{0}^{\\pi/3} 2\\cos(x) dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{\\frac{\\pi}{3}} 2\\cos(x)\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, Math.sqrt(3));
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Exp definite integral \\int_{0}^{\\ln 5} 3e^x dx = 12', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{\\ln 5} 3e^x\\,dx = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 12);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Exp definite integral yielding symbolic e^2 - 1: \\int_{0}^{2} e^x dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{2} e^x\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, Math.E ** 2 - 1);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', '1/x definite integral \\int_{1}^{e^3} \\frac{4}{x} dx = 12', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{1}^{e^3} \\frac{4}{x}\\,dx = $ [[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 12);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', '1/x definite integral yielding 3\\ln(4): \\int_{1}^{4} \\frac{3}{x} dx', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{1}^{4} \\frac{3}{x}\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 3 * Math.log(4));
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Absolute value \\int_{-2}^{3} |x - 1| dx = 13/2', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{-2}^{3} |x - 1|\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 13 / 2);
});

addTest('7. evaluating-definite-integrals', 'evaluating-definite-integrals', 'Absolute value \\int_{0}^{4} |2x - 5| dx = 17/2', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{0}^{4} \\left|2x - 5\\right|\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, 'evaluating-definite-integrals');
  return verifyExactScalarInput(res, 17 / 2);
});

// ----------------------------------------------------------------------------
// 8. integrating-piecewise-functions (Hàm số xác định theo từng khoảng)
// ----------------------------------------------------------------------------
addTest('8. integrating-piecewise-functions', 'integrating-piecewise-functions', '2-branch continuous piecewise numeric', () => {
  const raw = [
    'Cho hàm số $f(x) = \\begin{cases} 2x + 1 & \\text{khi } x < 2 \\\\ x^2 + 1 & \\text{khi } x \\ge 2 \\end{cases}$.',
    '',
    'Tính $\\displaystyle \\int_{0}^{5} f(x)\\,dx = $ [[☃ numeric-input 1]]'
  ].join('\n');
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'integrating-piecewise-functions');
  return verifyExactScalarInput(res, 48);
});

addTest('8. integrating-piecewise-functions', 'integrating-piecewise-functions', '2-branch jump discontinuity with trailing commas yielding exact fraction 10/3', () => {
  // On [-1,1]: x+2 -> 4; on [1,3]: 4 - x^2 -> 8 - 26/3 = -2/3; sum = 10/3.
  // Interval [-1, 3] width 4 does NOT divide evenly into 300 panels at x=1! Tests exact piecewise splitting!
  const raw = [
    'Cho $f(x) = \\begin{cases} x + 2, & x < 1 \\\\ 4 - x^2, & x \\ge 1 \\end{cases}$.',
    '',
    '$\\displaystyle \\int_{-1}^{3} f(x)\\,dx = $ [[☃ expression 1]]'
  ].join('\n');
  // [-1, 1]: int (x+2) dx = [x^2/2 + 2x]_{-1}^1 = (1/2 + 2) - (1/2 - 2) = 4.
  // [1, 3]: int (4 - x^2) dx = 8 - 26/3 = -2/3. Sum = 10/3!
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'integrating-piecewise-functions');
  return verifyExactScalarInput(res, 10 / 3);
});

addTest('8. integrating-piecewise-functions', 'integrating-piecewise-functions', '3-branch piecewise with < and \\le yielding exact fraction 85/6', () => {
  const raw = [
    'Cho $f(x) = \\begin{cases} -2x & \\text{nếu } x < 0 \\\\ x^2 & \\text{nếu } 0 \\le x < 2 \\\\ 6 - x & \\text{nếu } x \\ge 2 \\end{cases}$.',
    '',
    'Tính $\\displaystyle \\int_{-2}^{5} f(x)\\,dx = $ [[☃ expression 1]]'
  ].join('\n');
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'integrating-piecewise-functions');
  return verifyExactScalarInput(res, 85 / 6);
});

addTest('8. integrating-piecewise-functions', 'integrating-piecewise-functions', '3-branch piecewise with reversed bounds \\int_{4}^{-1} f(x) dx = -29/3', () => {
  const raw = [
    'Cho $f(x) = \\begin{cases} -2x & \\text{khi } x < 0 \\\\ x^2 & \\text{khi } 0 \\le x < 2 \\\\ 6 - x & \\text{khi } x \\ge 2 \\end{cases}$.',
    '',
    'Tính $\\displaystyle \\int_{4}^{-1} f(x)\\,dx = $ [[☃ expression 1]]'
  ].join('\n');
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'integrating-piecewise-functions');
  return verifyExactScalarInput(res, -29 / 3);
});

addTest('8. integrating-piecewise-functions', 'integrating-piecewise-functions', '\\int appearing BEFORE \\begin{cases} in prompt + Radio choices', () => {
  const raw = [
    'Tính $\\displaystyle \\int_{-2}^{3} g(x)\\,dx$, biết rằng:',
    '$g(x) = \\begin{cases} 3x^2 & \\text{với } x < 1 \\\\ 2x + 3 & \\text{với } x \\ge 1 \\end{cases}$',
    '',
    '[[☃ radio 1]]'
  ].join('\n');
  // [-2, 1]: [x^3]_{-2}^1 = 1 - (-8) = 9; [1, 3]: [x^2 + 3x]_1^3 = (9+9) - (1+3) = 14; total = 23
  const choices = makeChoices(['$15$', '$21$', '$23$', '$27$']);
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: raw,
    widgetType: 'radio',
    choices
  }, 'integrating-piecewise-functions');
  return verifyRadioResult(res, 2);
});

// ----------------------------------------------------------------------------
// 9. definite-integral-properties-2 (Tính chất tích phân trên các đoạn liền kề & tuyến tính)
// ----------------------------------------------------------------------------
addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Adjacent interval sum', () => {
  const raw = 'Cho $\\displaystyle \\int_{-6}^{1} f(x)\\,dx = 5$ và $\\displaystyle \\int_{1}^{4} f(x)\\,dx = -8$.\n\nTính $\\displaystyle \\int_{-6}^{4} f(x)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, -3);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Subinterval difference', () => {
  const raw = 'Biết $\\displaystyle \\int_{-2}^{7} f(x)\\,dx = 14$ và $\\displaystyle \\int_{-2}^{3} f(x)\\,dx = 9$.\n\nTính $\\displaystyle \\int_{3}^{7} f(x)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, 5);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Reversed bounds \\int_5^1 f(x) dx = -7', () => {
  const raw = 'Cho $\\displaystyle \\int_{1}^{5} f(x)\\,dx = 7$.\n\nTính $\\displaystyle \\int_{5}^{1} f(x)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, -7);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Reversed given bound + adjacent interval', () => {
  const raw = 'Cho $\\displaystyle \\int_{5}^{1} f(x)\\,dx = -4$ và $\\displaystyle \\int_{5}^{9} f(x)\\,dx = 6$.\n\nTính $\\displaystyle \\int_{1}^{9} f(x)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, 10);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Scaled integrand inside integral: \\int_1^5 3f(x) dx', () => {
  const raw = 'Cho $\\displaystyle \\int_{1}^{5} f(x)\\,dx = 4$.\n\nTính $\\displaystyle \\int_{1}^{5} 3f(x)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, 12);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Scaled + constant shift inside integral: \\int_1^5 (2f(x) + 4) dx = 28', () => {
  const raw = 'Cho $\\displaystyle \\int_{1}^{5} f(x)\\,dx = 6$.\n\nTính $\\displaystyle \\int_{1}^{5} (2f(x) + 4)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, 28);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Two functions f(x), g(x) + constant + reversed bound', () => {
  // int_2^6 f = 5, int_6^2 g = 3 => int_2^6 g = -3 => int_2^6 (3f(x) - 2g(x) - 1) dx = 15 + 6 - 4 = 17
  const raw = 'Biết $\\displaystyle \\int_{2}^{6} f(x)\\,dx = 5$ và $\\displaystyle \\int_{6}^{2} g(x)\\,dx = 3$.\n\nTính $\\displaystyle \\int_{2}^{6} (3f(x) - 2g(x) - 1)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'definite-integral-properties-2');
  return verifyExactScalarInput(res, 17);
});

addTest('9. definite-integral-properties-2', 'definite-integral-properties-2', 'Radio choice with fractional scaled integrand \\int_4^1 \\frac{f(x)}{2} dx', () => {
  // int_1^4 f(x) dx = 10 => int_4^1 f(x)/2 dx = -5
  const raw = 'Cho $\\displaystyle \\int_{1}^{4} f(x)\\,dx = 10$. Giá trị của $\\displaystyle \\int_{4}^{1} \\frac{f(x)}{2}\\,dx$ là:\n\n[[☃ radio 1]]';
  const choices = makeChoices(['$5$', '$-5$', '$20$', '$-20$']);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'definite-integral-properties-2');
  return verifyRadioResult(res, 1);
});

// ----------------------------------------------------------------------------
// 10. understanding-the-fundamental-theorem-of-calculus (Công thức tính diện tích hình học từ đồ thị)
// ----------------------------------------------------------------------------
addTest('10. ftc-geometric-area', 'understanding-the-fundamental-theorem-of-calculus', 'Vietnamese graphie alt-text shaded areas above & below Ox (with comma decimal)', () => {
  const raw = 'Đồ thị của hàm số $y = f(x)$ được cho như hình dưới đây.\n\nTính $\\displaystyle \\int_{-5}^{4} f(x)\\,dx = $ [[☃ expression 1]]';
  const graphAlts = [
    'Đồ thị hàm số y = f(x). Miền từ x = -5 đến x = -1 nằm phía trên trục hoành có diện tích bằng 7,5. Miền từ x = -1 đến x = 4 nằm phía dưới trục hoành có diện tích bằng 6.'
  ];
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, graphAlts, widgetType: 'expression' }, 'understanding-the-fundamental-theorem-of-calculus');
  return verifyExactScalarInput(res, 1.5);
});

addTest('10. ftc-geometric-area', 'understanding-the-fundamental-theorem-of-calculus', 'Graphie polyline segments (trapezoid above Ox + triangle below Ox)', () => {
  const raw = 'Đồ thị hàm số $f$ gồm các đoạn thẳng nối các điểm như hình vẽ.\n\nTính $\\displaystyle \\int_{-6}^{6} f(x)\\,dx = $ [[☃ expression 1]]';
  const graphAlts = [
    'Đồ thị của hàm số y = f(x) gồm các đoạn thẳng nối lần lượt các điểm (-6, 0), (-4, 4), (-1, 4), (1, 0), (4, -3) và (6, 0).'
  ];
  // [-6, 1]: trapezoid bases 7 and 3, height 4 => +20; [1, 6]: triangle base 5, height 3 below Ox => -15/2; sum = 25/2
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, graphAlts, widgetType: 'expression' }, 'understanding-the-fundamental-theorem-of-calculus');
  return verifyExactScalarInput(res, 25 / 2);
});

addTest('10. ftc-geometric-area', 'understanding-the-fundamental-theorem-of-calculus', 'Graphie polyline subinterval with reversed bounds \\int_{4}^{-4} f(x) dx = -23/2', () => {
  const raw = 'Đồ thị hàm số $f$ gồm các đoạn thẳng như hình vẽ.\n\nTính $\\displaystyle \\int_{4}^{-4} f(x)\\,dx = $ [[☃ expression 1]]';
  const graphAlts = [
    'A piecewise linear graph of y = f(x) with line segments connecting (-6, 0), (-4, 4), (-1, 4), (1, 0), (4, -3), and (6, 0).'
  ];
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, graphAlts, widgetType: 'expression' }, 'understanding-the-fundamental-theorem-of-calculus');
  return verifyExactScalarInput(res, -23 / 2);
});

addTest('10. ftc-geometric-area', 'understanding-the-fundamental-theorem-of-calculus', 'Graphie semicircle below Ox: \\int_0^4 f(x) dx = -2\\pi', () => {
  const raw = 'Đồ thị của $f(x)$ trên đoạn $[0; 4]$ là một nửa đường tròn như hình vẽ.\n\n$\\displaystyle \\int_{0}^{4} f(x)\\,dx = $ [[☃ expression 1]]';
  const graphAlts = [
    'Đồ thị hàm số f là một nửa đường tròn tâm (2, 0) bán kính 2 nằm phía dưới trục hoành từ x = 0 đến x = 4.'
  ];
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, graphAlts, widgetType: 'expression' }, 'understanding-the-fundamental-theorem-of-calculus');
  return verifyExactScalarInput(res, -2 * Math.PI);
});

addTest('10. ftc-geometric-area', 'understanding-the-fundamental-theorem-of-calculus', 'Graphie semicircle above Ox + triangle below Ox -> 2\\pi - 6', () => {
  const raw = 'Đồ thị hàm số $f$ gồm một nửa đường tròn và một đoạn thẳng như hình vẽ.\n\nTính $\\displaystyle \\int_{-4}^{3} f(x)\\,dx = $ [[☃ expression 1]]';
  const graphAlts = [
    'Đồ thị hàm số f gồm nửa đường tròn từ (-4, 0) đến (0, 0) nằm phía trên trục hoành có bán kính 2, và đoạn thẳng nối từ (0, 0) đến (3, -4).'
  ];
  // Semicircle radius 2 above Ox => +2*pi; triangle on [0,3] from (0,0) to (3,-4) => -1/2 * 3 * 4 = -6; total = 2*pi - 6
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, graphAlts, widgetType: 'expression' }, 'understanding-the-fundamental-theorem-of-calculus');
  return verifyExactScalarInput(res, 2 * Math.PI - 6);
});

addTest('10. ftc-geometric-area', 'understanding-the-fundamental-theorem-of-calculus', 'Scaled + shifted integrand with Graphie area: \\int_{-4}^{2} (2f(x) + 3) dx', () => {
  const raw = 'Dựa vào diện tích trên đồ thị hàm số $f$, hãy tính:\n\n$\\displaystyle \\int_{-4}^{2} (2f(x) + 3)\\,dx = $ [[☃ numeric-input 1]]';
  const graphAlts = [
    'From x = -4 to x = 0, the graph is above the x-axis with area 5. From x = 0 to x = 2, the graph is below the x-axis with area 2.'
  ];
  // int_{-4}^2 f = 5 - 2 = 3 => 2*(3) + 3*(2 - (-4)) = 6 + 18 = 24
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, graphAlts, widgetType: 'numeric' }, 'understanding-the-fundamental-theorem-of-calculus');
  return verifyExactScalarInput(res, 24);
});

// ----------------------------------------------------------------------------
// 11. area-between-two-curves-given-end-points (Diện tích giữa hai đường cong khi biết điểm đầu & cuối)
// ----------------------------------------------------------------------------
addTest('11. area-given-endpoints', 'area-between-two-curves-given-end-points', 'Exact fraction area between f(x)=x^2+2 and g(x)=-x from x=0 to x=3', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi đồ thị hàm số $f(x) = x^2 + 2$, $g(x) = -x$, đường thẳng $x = 0$ và $x = 3$.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'area-between-two-curves-given-end-points');
  return verifyExactScalarInput(res, 39 / 2);
});

addTest('11. area-given-endpoints', 'area-between-two-curves-given-end-points', 'Closed interval [a; b] notation [-1; 1] (must NOT fall back to full intersections!)', () => {
  // Intersections of 6 - x^2 and x are x = -3 and x = 2, NOT -1 and 1!
  const raw = 'Tìm diện tích của hình phẳng giới hạn bởi $f(x) = 6 - x^2$ và $g(x) = x$ trên đoạn $[-1; 1]$.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'area-between-two-curves-given-end-points');
  return verifyExactScalarInput(res, 34 / 3);
});

addTest('11. area-given-endpoints', 'area-between-two-curves-given-end-points', 'Trig curves with LaTeX \\pi fraction bounds x = 0 to x = \\pi/3', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi $f(x) = 2\\cos(x)$ và $g(x) = -\\cos(x)$ từ $x = 0$ đến $x = \\dfrac{\\pi}{3}$.\n\n[[☃ expression 1]]';
  // int_0^{pi/3} 3 cos x dx = 3 sin(pi/3) = 3*sqrt(3)/2
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'area-between-two-curves-given-end-points');
  return verifyExactScalarInput(res, (3 * Math.sqrt(3)) / 2);
});

addTest('11. area-given-endpoints', 'area-between-two-curves-given-end-points', '3-decimal rounding: f(x) = e^x and g(x) = x^2 from x = 0 to x = 2', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi $f(x) = e^x$ và $g(x) = x^2$ từ $x = 0$ đến $x = 2$. Làm tròn đáp án đến chữ số thập phân thứ ba.\n\n[[☃ numeric-input 1]]';
  const expected = (Math.E ** 2 - 1) - 8 / 3; // ~ 3.722389...
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'area-between-two-curves-given-end-points');
  return verifyRoundedDecimalInput(res, expected, 3);
});

addTest('11. area-given-endpoints', 'area-between-two-curves-given-end-points', 'Radio integral formula in dy: x = y^2 + 1 and x = -y - 1 from y = -1 to y = 2', () => {
  const raw = 'Biểu thức tích phân nào biểu diễn diện tích của hình phẳng giới hạn bởi $x = y^2 + 1$ và $x = -y - 1$ từ $y = -1$ đến $y = 2$?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\int_{-1}^{2} (-y - 1 - (y^2 + 1))\\,dy$',
    '$\\displaystyle \\int_{-1}^{2} (y^2 + y + 2)\\,dy$',
    '$\\displaystyle \\int_{-1}^{2} (y^2 - y)\\,dy$',
    '$\\displaystyle \\int_{1}^{5} (y^2 + y + 2)\\,dy$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'area-between-two-curves-given-end-points');
  return verifyRadioResult(res, 1);
});

// ----------------------------------------------------------------------------
// 12. find-the-area-between-two-curves (Diện tích giữa hai đường cong tự tìm giao điểm)
// ----------------------------------------------------------------------------
addTest('12. find-area-between-curves', 'find-the-area-between-two-curves', 'Auto-intersection parabola & line: f(x) = 4 - x^2 and g(x) = x + 2 -> 9/2', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi đồ thị $f(x) = 4 - x^2$ và $g(x) = x + 2$.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'find-the-area-between-two-curves');
  return verifyExactScalarInput(res, 9 / 2);
});

addTest('12. find-area-between-curves', 'find-the-area-between-two-curves', 'Two parabolas: y = x^2 - 4x + 3 and y = -x^2 + 2x + 3 -> 9', () => {
  const raw = 'Tìm diện tích của hình phẳng giới hạn bởi hai đường cong $y = x^2 - 4x + 3$ và $y = -x^2 + 2x + 3$.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'find-the-area-between-two-curves');
  return verifyExactScalarInput(res, 9);
});

addTest('12. find-area-between-curves', 'find-the-area-between-two-curves', 'Curves in terms of y: x = y^2 - 2 and x = y -> 9/2', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi đường cong $x = y^2 - 2$ và đường thẳng $x = y$.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'find-the-area-between-two-curves');
  return verifyExactScalarInput(res, 9 / 2);
});

addTest('12. find-area-between-curves', 'find-the-area-between-two-curves', 'Single curve + trục hoành + vertical line x = 9: y = \\sqrt{x} -> 18', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi đồ thị hàm số $y = \\sqrt{x}$, trục hoành và đường thẳng $x = 9$.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'find-the-area-between-two-curves');
  return verifyExactScalarInput(res, 18);
});

addTest('12. find-area-between-curves', 'find-the-area-between-two-curves', '3-decimal rounding with transcendental intersections: f(x) = \\ln(x + 2) and g(x) = x^2 - 2', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi $f(x) = \\ln(x + 2)$ và $g(x) = x^2 - 2$. Làm tròn đến chữ số thập phân thứ ba.\n\n[[☃ numeric-input 1]]';
  // Intersections: x1 ~ -1.31409689, x2 ~ 1.78004145; area ~ 5.839
  const h = (x) => Math.log(x + 2) - (x * x - 2);
  let lo = -1.99, hi = 0;
  for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (h(m) > 0) hi = m; else lo = m; }
  const r1 = 0.5 * (lo + hi);
  lo = 0; hi = 3;
  for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (h(m) > 0) lo = m; else hi = m; }
  const r2 = 0.5 * (lo + hi);
  const expected = KAVSolver.numericIntegrate(h, r1, r2, 100);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'find-the-area-between-two-curves');
  return verifyRoundedDecimalInput(res, expected, 3);
});

addTest('12. find-area-between-curves', 'find-the-area-between-two-curves', 'Radio choice with symbolic f(x) - g(x)', () => {
  const raw = 'Cho $f(x) = 8 - x^2$ và $g(x) = x^2$. Biểu thức nào biểu diễn diện tích của hình phẳng giới hạn bởi đồ thị $f$ và $g$?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\int_{-2}^{2} (g(x) - f(x))\\,dx$',
    '$\\displaystyle \\int_{0}^{2} (f(x) - g(x))\\,dx$',
    '$\\displaystyle \\int_{-2}^{2} (f(x) - g(x))\\,dx$',
    '$\\displaystyle \\int_{-4}^{4} (f(x) - g(x))\\,dx$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'find-the-area-between-two-curves');
  return verifyRadioResult(res, 2);
});

// ----------------------------------------------------------------------------
// 13. area-between-curves-that-intersect-at-more-than-two-points (Giao nhau tại >= 3 điểm)
// ----------------------------------------------------------------------------
addTest('13. area-3plus-intersections', 'area-between-curves-that-intersect-at-more-than-two-points', 'Non-symmetric 3 intersections: f(x) = x^3 - 2x^2 - 3x and g(x) = 0 -> 71/6', () => {
  const raw = 'Tính tổng diện tích của hai hình phẳng giới hạn bởi đồ thị $f(x) = x^3 - 2x^2 - 3x$ và trục hoành $y = 0$.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'area-between-curves-that-intersect-at-more-than-two-points');
  return verifyExactScalarInput(res, 71 / 6);
});

addTest('13. area-3plus-intersections', 'area-between-curves-that-intersect-at-more-than-two-points', 'Cubic & line: f(x) = x^3 - 6x^2 + 9x and g(x) = x -> 8', () => {
  const raw = 'Tính diện tích của hình phẳng giới hạn bởi $f(x) = x^3 - 6x^2 + 9x$ và $g(x) = x$.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'area-between-curves-that-intersect-at-more-than-two-points');
  return verifyExactScalarInput(res, 8);
});

addTest('13. area-3plus-intersections', 'area-between-curves-that-intersect-at-more-than-two-points', 'Radio sum of TWO definite integrals with explicit polynomials', () => {
  // f(x) = x^3 - 2x^2 - 3x, g(x) = 0 -> roots -1, 0, 3; f > 0 on (-1,0), f < 0 on (0,3)
  const raw = 'Biểu thức nào biểu diễn tổng diện tích của hai hình phẳng giới hạn bởi $f(x) = x^3 - 2x^2 - 3x$ và $g(x) = 0$?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\int_{-1}^{3} (x^3 - 2x^2 - 3x)\\,dx$',
    '$\\displaystyle \\int_{-1}^{0} -(x^3 - 2x^2 - 3x)\\,dx + \\int_{0}^{3} (x^3 - 2x^2 - 3x)\\,dx$',
    '$\\displaystyle \\int_{-1}^{0} (x^3 - 2x^2 - 3x)\\,dx + \\int_{0}^{3} (-x^3 + 2x^2 + 3x)\\,dx$',
    '$\\displaystyle \\int_{-1}^{0} (x^3 - 2x^2 - 3x)\\,dx - \\int_{3}^{0} (x^3 - 2x^2 - 3x)\\,dx$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'area-between-curves-that-intersect-at-more-than-two-points');
  return verifyRadioResult(res, 2);
});

addTest('13. area-3plus-intersections', 'area-between-curves-that-intersect-at-more-than-two-points', 'Radio sum of TWO definite integrals with symbolic f(x) and g(x)', () => {
  // f(x) = x^3 - 6x^2 + 9x, g(x) = x -> roots 0, 2, 4; on (0,2): f(1)=4 > g(1)=1; on (2,4): f(3)=0 < g(3)=3
  const raw = 'Cho $f(x) = x^3 - 6x^2 + 9x$ và $g(x) = x$. Biểu thức nào biểu diễn tổng diện tích giới hạn bởi đồ thị của $f$ và $g$?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\int_{0}^{2} (g(x) - f(x))\\,dx + \\int_{2}^{4} (f(x) - g(x))\\,dx$',
    '$\\displaystyle \\int_{0}^{2} (f(x) - g(x))\\,dx + \\int_{2}^{4} (g(x) - f(x))\\,dx$',
    '$\\displaystyle \\int_{0}^{4} (f(x) - g(x))\\,dx$',
    '$\\displaystyle \\int_{0}^{2} (f(x) - g(x))\\,dx + \\int_{2}^{4} (f(x) - g(x))\\,dx$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'area-between-curves-that-intersect-at-more-than-two-points');
  return verifyRadioResult(res, 1);
});

addTest('13. area-3plus-intersections', 'area-between-curves-that-intersect-at-more-than-two-points', '3-decimal rounding for transcendental 3-intersection area: f(x) = 4\\sin(x) and g(x) = x', () => {
  const raw = 'Tính tổng diện tích của hai hình phẳng giới hạn bởi $f(x) = 4\\sin(x)$ và $g(x) = x$. Làm tròn đáp án đến chữ số thập phân thứ ba.\n\n[[☃ numeric-input 1]]';
  let lo = 1.5, hi = 3.1;
  for (let i = 0; i < 60; i++) {
    const m = 0.5 * (lo + hi);
    if (4 * Math.sin(m) - m > 0) lo = m; else hi = m;
  }
  const r = 0.5 * (lo + hi);
  const expected = 2 * (4 * (1 - Math.cos(r)) - 0.5 * r * r);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'area-between-curves-that-intersect-at-more-than-two-points');
  return verifyRoundedDecimalInput(res, expected, 3);
});

// ----------------------------------------------------------------------------
// 14. volumes-of-solids-of-known-cross-section (Thể tích thiết diện vuông/chữ nhật 1)
// ----------------------------------------------------------------------------
addTest('14. volumes-known-cross-section-1', 'volumes-of-solids-of-known-cross-section', 'Square cross-sections perp Ox: y = \\sqrt{x}, trục hoành, x = 4 -> 8', () => {
  const raw = 'Đáy của một khối đặc là hình phẳng giới hạn bởi $y = \\sqrt{x}$, trục hoành và đường thẳng $x = 4$. Các thiết diện vuông góc với trục $Ox$ là những hình vuông. Tính thể tích của khối đó.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'volumes-of-solids-of-known-cross-section');
  return verifyExactScalarInput(res, 8);
});

addTest('14. volumes-known-cross-section-1', 'volumes-of-solids-of-known-cross-section', 'Square cross-sections perp Ox: f(x) = 4 - x^2 and g(x) = 0 -> 512/15', () => {
  const raw = 'Đáy của một khối là miền giới hạn bởi $f(x) = 4 - x^2$ và $g(x) = 0$. Thiết diện cắt bởi mặt phẳng vuông góc với trục $Ox$ là hình vuông. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-of-solids-of-known-cross-section');
  return verifyExactScalarInput(res, 512 / 15);
});

addTest('14. volumes-known-cross-section-1', 'volumes-of-solids-of-known-cross-section', 'Square cross-sections perp Oy (dy): y = x^2, trục tung, y = 4 (first quadrant) -> 8', () => {
  const raw = 'Đáy của một khối là miền phẳng trong góc phần tư thứ nhất giới hạn bởi đồ thị $y = x^2$, trục tung và đường thẳng $y = 4$. Các thiết diện vuông góc với trục $Oy$ là các hình vuông. Tính thể tích của khối.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'volumes-of-solids-of-known-cross-section');
  return verifyExactScalarInput(res, 8);
});

addTest('14. volumes-known-cross-section-1', 'volumes-of-solids-of-known-cross-section', 'Ellipse base 4x^2 + 9y^2 = 36, square cross-sections perp Oy -> 96', () => {
  const raw = 'Đáy của một khối là miền elip được giới hạn bởi $4x^2 + 9y^2 = 36$. Thiết diện vuông góc với trục $Oy$ là các hình vuông. Tính thể tích của khối.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'volumes-of-solids-of-known-cross-section');
  return verifyExactScalarInput(res, 96);
});

addTest('14. volumes-known-cross-section-1', 'volumes-of-solids-of-known-cross-section', 'Radio integral setup (dx) with symbolic f(x), g(x)', () => {
  const raw = 'Gọi $R$ là hình phẳng giới hạn bởi $f(x) = 6 - x^2$ và $g(x) = x$ (từ $x = -3$ đến $x = 2$). $R$ là đáy của một khối mà thiết diện vuông góc với trục $Ox$ là hình vuông. Biểu thức nào biểu diễn thể tích của khối?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\int_{-3}^{2} (f(x) - g(x))\\,dx$',
    '$\\displaystyle \\pi \\int_{-3}^{2} (f(x) - g(x))^2\\,dx$',
    '$\\displaystyle \\int_{-3}^{2} (f(x) - g(x))^2\\,dx$',
    '$\\displaystyle \\int_{-3}^{2} ((f(x))^2 - (g(x))^2)\\,dx$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'volumes-of-solids-of-known-cross-section');
  return verifyRadioResult(res, 2);
});

addTest('14. volumes-known-cross-section-1', 'volumes-of-solids-of-known-cross-section', 'Radio integral setup (dy) perpendicular to Oy', () => {
  const raw = 'Đáy của một khối là miền trong góc phần tư thứ nhất giới hạn bởi $y = x^3$, trục tung và $y = 8$. Thiết diện vuông góc với trục $Oy$ là hình vuông. Biểu thức nào biểu diễn thể tích của khối?\n\n[[☃ radio 1]]';
  // x = y^{1/3}, s(y) = y^{1/3} => V = int_0^8 (y^{1/3})^2 dy = int_0^8 y^{2/3} dy = 96/5 = 19.2
  const choices = makeChoices([
    '$\\displaystyle \\int_{0}^{2} x^6\\,dx$',
    '$\\displaystyle \\int_{0}^{8} y^{\\frac{2}{3}}\\,dy$',
    '$\\displaystyle \\int_{0}^{8} y^2\\,dy$',
    '$\\displaystyle \\pi \\int_{0}^{8} y^{\\frac{2}{3}}\\,dy$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'volumes-of-solids-of-known-cross-section');
  return verifyRadioResult(res, 1);
});

// ----------------------------------------------------------------------------
// 15. volumes-with-square-and-rectangle-cross-sections (Thể tích thiết diện vuông/chữ nhật 2)
// ----------------------------------------------------------------------------
addTest('15. volumes-square-rectangle-2', 'volumes-with-square-and-rectangle-cross-sections', 'Rectangle cross-section with constant height h = 5 -> 160/3', () => {
  const raw = 'Đáy của một khối là hình phẳng giới hạn bởi $y = 4 - x^2$ và trục hoành $y = 0$. Thiết diện vuông góc với trục $Ox$ là các hình chữ nhật có chiều cao bằng $5$. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-square-and-rectangle-cross-sections');
  return verifyExactScalarInput(res, 160 / 3);
});

addTest('15. volumes-square-rectangle-2', 'volumes-with-square-and-rectangle-cross-sections', 'Rectangle cross-section with height = 3 times base -> 8', () => {
  const raw = 'Đáy của một khối là miền trong góc phần tư thứ nhất giới hạn bởi đường thẳng $y = 2 - x$, trục hoành và trục tung. Thiết diện vuông góc với trục $Ox$ là hình chữ nhật có chiều cao gấp $3$ lần độ dài cạnh đáy. Tính thể tích của khối.\n\n[[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, 'volumes-with-square-and-rectangle-cross-sections');
  return verifyExactScalarInput(res, 8);
});

addTest('15. volumes-square-rectangle-2', 'volumes-with-square-and-rectangle-cross-sections', 'Rectangle cross-section with height = half base ("bằng một nửa cạnh đáy") -> 256/15', () => {
  const raw = 'Đáy của một khối là miền giới hạn bởi $f(x) = x^2$ và $g(x) = 4$. Các thiết diện vuông góc với trục $Ox$ là hình chữ nhật có chiều cao bằng một nửa cạnh đáy nằm trong mặt phẳng đáy. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-square-and-rectangle-cross-sections');
  return verifyExactScalarInput(res, 256 / 15);
});

addTest('15. volumes-square-rectangle-2', 'volumes-with-square-and-rectangle-cross-sections', 'Rectangle cross-section with variable height h(x) = x + 1 -> 272/15', () => {
  const raw = 'Đáy của một khối là miền giới hạn bởi $y = \\sqrt{x}$, trục hoành và $x = 4$. Thiết diện vuông góc với trục $Ox$ là các hình chữ nhật có chiều cao là $x + 1$. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-square-and-rectangle-cross-sections');
  return verifyExactScalarInput(res, 272 / 15);
});

addTest('15. volumes-square-rectangle-2', 'volumes-with-square-and-rectangle-cross-sections', 'Square cross-sections perp Oy between x = y^2 and x = 2 - y^2 -> 64/15', () => {
  const raw = 'Đáy của một khối là miền phẳng giới hạn bởi hai đường cong $x = y^2$ và $x = 2 - y^2$. Các thiết diện vuông góc với trục $Oy$ là những hình vuông. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-square-and-rectangle-cross-sections');
  return verifyExactScalarInput(res, 64 / 15);
});

// ----------------------------------------------------------------------------
// 16. volumes-with-triangles-and-semicircles-cross-sections (Tam giác & nửa hình tròn)
// ----------------------------------------------------------------------------
addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Semicircle perp Ox: y = \\sqrt{x}, trục hoành, x = 4 -> \\pi', () => {
  const raw = 'Đáy của một khối là hình phẳng giới hạn bởi $y = \\sqrt{x}$, trục hoành và đường thẳng $x = 4$. Thiết diện vuông góc với trục $Ox$ là các nửa hình tròn có đường kính nằm trên đáy. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyExactScalarInput(res, Math.PI);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Semicircle perp Ox with denominator 560: f(x) = \\sqrt{x} and g(x) = x^2 -> 9\\pi/560', () => {
  const raw = 'Đáy của một khối là hình phẳng giới hạn bởi $f(x) = \\sqrt{x}$ và $g(x) = x^2$. Các thiết diện vuông góc với trục $Ox$ là nửa hình tròn. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyExactScalarInput(res, (9 * Math.PI) / 560);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Equilateral triangle perp Ox: y = 4 - x^2 and trục hoành -> 128\\sqrt{3}/15', () => {
  const raw = 'Đáy của một khối là miền giới hạn bởi $y = 4 - x^2$ và trục hoành. Thiết diện vuông góc với trục $Ox$ là các tam giác đều. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyExactScalarInput(res, (128 * Math.sqrt(3)) / 15);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Isosceles right triangle with LEG in base -> 9/2', () => {
  const raw = 'Đáy của một khối là miền trong góc phần tư thứ nhất giới hạn bởi $y = 3 - x$, trục hoành và trục tung. Thiết diện vuông góc với trục $Ox$ là các tam giác vuông cân có một cạnh góc vuông nằm trên mặt phẳng đáy. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyExactScalarInput(res, 9 / 2);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Isosceles right triangle with HYPOTENUSE in base -> 9/4', () => {
  const raw = 'Đáy của một khối là miền trong góc phần tư thứ nhất giới hạn bởi $y = 3 - x$, trục hoành và trục tung. Thiết diện vuông góc với trục $Ox$ là các tam giác vuông cân có cạnh huyền nằm trên mặt phẳng đáy. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyExactScalarInput(res, 9 / 4);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Semicircle perp Oy: y = x^2, trục tung, y = 4 (first quadrant) -> \\pi', () => {
  const raw = 'Đáy của một khối là miền phẳng trong góc phần tư thứ nhất giới hạn bởi $y = x^2$, trục tung và $y = 4$. Thiết diện vuông góc với trục $Oy$ là các nửa hình tròn. Tính thể tích chính xác của khối.\n\n[[☃ expression 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyExactScalarInput(res, Math.PI);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Radio integral formula (dx) for semicircle cross-section', () => {
  const raw = 'Gọi $R$ là miền giới hạn bởi $f(x) = 4 - x^2$ và $g(x) = x + 2$. $R$ là đáy của một khối có thiết diện vuông góc với trục $Ox$ là nửa hình tròn. Biểu thức nào biểu diễn thể tích của khối?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\frac{\\pi}{2} \\int_{-2}^{1} (f(x) - g(x))^2\\,dx$',
    '$\\displaystyle \\frac{\\pi}{4} \\int_{-2}^{1} (f(x) - g(x))^2\\,dx$',
    '$\\displaystyle \\frac{\\pi}{8} \\int_{-2}^{1} (f(x) - g(x))^2\\,dx$',
    '$\\displaystyle \\pi \\int_{-2}^{1} (f(x) - g(x))^2\\,dx$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyRadioResult(res, 2);
});

addTest('16. volumes-triangles-semicircles', 'volumes-with-triangles-and-semicircles-cross-sections', 'Radio integral formula (dy) for equilateral triangle perp Oy', () => {
  const raw = 'Đáy của một khối là miền giới hạn bởi $x = y^2$ và $x = 4$. Thiết diện vuông góc với trục $Oy$ là các tam giác đều. Biểu thức tích phân nào tính thể tích của khối?\n\n[[☃ radio 1]]';
  const choices = makeChoices([
    '$\\displaystyle \\frac{\\sqrt{3}}{2} \\int_{-2}^{2} (4 - y^2)^2\\,dy$',
    '$\\displaystyle \\frac{\\sqrt{3}}{4} \\int_{-2}^{2} (4 - y^2)^2\\,dy$',
    '$\\displaystyle \\frac{\\sqrt{3}}{4} \\int_{0}^{4} (4 - y^2)^2\\,dy$',
    '$\\displaystyle \\frac{1}{2} \\int_{-2}^{2} (4 - y^2)^2\\,dy$'
  ]);
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'radio', choices }, 'volumes-with-triangles-and-semicircles-cross-sections');
  return verifyRadioResult(res, 1);
});

// ----------------------------------------------------------------------------
// 17. Quiz 1, Quiz 2 & Unit Test (Testing slug-independence on real Quiz/Test URLs!)
// ----------------------------------------------------------------------------
const QUIZ1_SLUG = 'x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-1';
const QUIZ2_SLUG = 'x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-2';
const UNIT_TEST_SLUG = 'x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-unit-test';

addTest('17. Quizzes & Unit Test', QUIZ1_SLUG, 'Quiz 1: Mixed trig + exp + 1/x antiderivative', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int \\left(\\frac{\\cos x}{4} - 3e^x + \\frac{2}{x}\\right)\\,dx = $ [[☃ expression 1]] $+ C$',
    widgetType: 'expression',
    hasPlusCOutside: true
  }, QUIZ1_SLUG);
  return verifyAntiderivativeResult(res, {
    variable: 'x',
    expectedFn: (x) => 0.25 * Math.sin(x) - 3 * Math.exp(x) + 2 * Math.log(Math.abs(x)),
    hasPlusCOutside: true
  });
});

addTest('17. Quizzes & Unit Test', QUIZ1_SLUG, 'Quiz 1: IVP on Quiz 1 slug', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: 'Cho $f\'(x) = 6x - 4$ và $f(2) = 9$. Giá trị của $f(-1)$ bằng bao nhiêu?\n\n[[☃ numeric-input 1]]',
    widgetType: 'numeric'
  }, QUIZ1_SLUG);
  // F(x) = 3x^2 - 4x + C; F(2) = 12 - 8 + C = 9 => C = 5; F(-1) = 3 + 4 + 5 = 12
  return verifyExactScalarInput(res, 12);
});

addTest('17. Quizzes & Unit Test', QUIZ2_SLUG, 'Quiz 2: Definite integral with absolute value on Quiz 2 slug', () => {
  const res = KAVSolver.solveFullQuestion({
    rawQuestionContent: '$\\displaystyle \\int_{-3}^{2} |x + 1|\\,dx = $ [[☃ expression 1]]',
    widgetType: 'expression'
  }, QUIZ2_SLUG);
  // [-3,-1]: base 2 height 2 => 2; [-1,2]: base 3 height 3 => 9/2; total = 13/2
  return verifyExactScalarInput(res, 13 / 2);
});

addTest('17. Quizzes & Unit Test', QUIZ2_SLUG, 'Quiz 2: Linear combination inside definite integral on Quiz 2 slug', () => {
  const raw = 'Cho $\\displaystyle \\int_{-1}^{3} f(x)\\,dx = -5$.\n\nTính $\\displaystyle \\int_{-1}^{3} (4f(x) - 3)\\,dx = $ [[☃ numeric-input 1]]';
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'numeric' }, QUIZ2_SLUG);
  // 4*(-5) - 3*(4) = -32
  return verifyExactScalarInput(res, -32);
});

addTest('17. Quizzes & Unit Test', UNIT_TEST_SLUG, 'Unit Test: Area phrased "diện tích miền phẳng giới hạn bởi..." (no area-between slug!)', () => {
  const raw = 'Tính diện tích miền phẳng giới hạn bởi các đường $f(x) = 9 - x^2$ và $g(x) = 2x + 6$.\n\n[[☃ expression 1]]';
  // 9 - x^2 = 2x + 6 => x^2 + 2x - 3 = 0 => x = -3, 1; int_{-3}^1 (3 - 2x - x^2) dx = [3x - x^2 - x^3/3]_{-3}^1 = (3 - 1 - 1/3) - (-9 - 9 + 9) = 5/3 - (-9) = 32/3
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, UNIT_TEST_SLUG);
  return verifyExactScalarInput(res, 32 / 3);
});

addTest('17. Quizzes & Unit Test', UNIT_TEST_SLUG, 'Unit Test: Volume phrased "Tính thể tích vật thể đó" (no volumes- slug!)', () => {
  const raw = 'Đáy của một vật thể là miền phẳng giới hạn bởi $y = 2\\sqrt{x}$, trục hoành và đường thẳng $x = 3$. Các thiết diện vuông góc với trục $Ox$ là những tam giác đều. Tính thể tích vật thể đó.\n\n[[☃ expression 1]]';
  // s(x) = 2*sqrt(x), s^2 = 4x => V = (sqrt(3)/4) * int_0^3 4x dx = sqrt(3) * 9/2 = 9*sqrt(3)/2
  const res = KAVSolver.solveFullQuestion({ rawQuestionContent: raw, widgetType: 'expression' }, UNIT_TEST_SLUG);
  return verifyExactScalarInput(res, (9 * Math.sqrt(3)) / 2);
});

// ============================================================================
// Execute All Tests & Print Report
// ============================================================================

let passed = 0;
let failed = 0;
const failures = [];
const byGroup = new Map();

for (const t of results) {
  let outcome;
  try {
    outcome = t.runFn();
  } catch (err) {
    outcome = { pass: false, reason: `Uncaught exception: ${err.stack || err.message}` };
  }

  if (!byGroup.has(t.group)) byGroup.set(t.group, { pass: 0, fail: 0 });
  const stat = byGroup.get(t.group);

  if (outcome.pass) {
    passed++;
    stat.pass++;
    console.log(`  [PASS] ${t.group} :: ${t.name}`);
  } else {
    failed++;
    stat.fail++;
    failures.push({ ...t, reason: outcome.reason });
    console.log(`  [FAIL] ${t.group} :: ${t.name}\n         -> ${outcome.reason}`);
  }
}

console.log('\n======================================================================');
console.log('CHAPTER 3 TEST SUMMARY BY EXERCISE');
console.log('======================================================================');
for (const [grp, st] of byGroup.entries()) {
  const mark = st.fail === 0 ? 'OK  ' : 'FAIL';
  console.log(`  [${mark}] ${grp.padEnd(42)} ${st.pass}/${st.pass + st.fail}`);
}
console.log('----------------------------------------------------------------------');
console.log(`TOTAL: ${passed} passed, ${failed} failed (out of ${results.length} tests)`);
console.log('======================================================================');

if (failures.length > 0) {
  process.exitCode = 1;
}
