/**
 * Permanent Regression Benchmark: ALL 107 Real Live KAV Toán 12 Questions Across All 25 Exercises
 * Verifies 107/107 = 100% solved directly on first try with ZERO hints!
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const KAVSolver = require('../src/solver.js');

const dataset = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'fixtures', 'real_kav_toan12_107.json'), 'utf8')
);

function evalNumericStr(s) {
  if (s === null || s === undefined) return NaN;
  const cleaned = String(s)
    .replace(/\$/g, '')
    .replace(/\{,\}/g, '.')
    .replace(/,/g, '.')
    .replace(/\\dfrac/g, '\\frac')
    .replace(/\\cdot/g, '*')
    .replace(/\\pi/g, `(${Math.PI})`)
    .replace(/\\sqrt\{([^}]+)\}/g, 'Math.sqrt($1)')
    .replace(/\\ln\(([^)]+)\)/g, 'Math.log($1)')
    .replace(/\\ln\s*(\d+)/g, 'Math.log($1)')
    .replace(/e\^\{([^}]+)\}/g, 'Math.exp($1)')
    .replace(/e\^(-?\d+)/g, 'Math.exp($1)')
    .replace(/\^/g, '**')
    .trim();

  // Convert nested \frac{a}{b} iteratively
  let expr = cleaned;
  for (let i = 0; i < 6; i++) {
    const next = expr.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    if (next === expr) break;
    expr = next;
  }
  expr = expr
    .replace(/(\d)(\()/g, '$1*$2')
    .replace(/(\))(\d)/g, '$1*$2')
    .replace(/(\))(Math\.)/g, '$1*$2')
    .replace(/(\d)(Math\.)/g, '$1*$2');

  try {
    const v = Function(`"use strict"; return (${expr});`)();
    return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
  } catch (_) {
    return NaN;
  }
}

function areAntiderivativesEquivalent(gotLatex, expectedLatex, variable = 'x') {
  const vars = Array.from(new Set(['x', 'y', 'z', 't', 'u', 'a', 'b', variable]));
  const gNorm = String(gotLatex || '').replace(/\s+/g, '').replace(/\+C$/i, '');
  const eNorm = String(expectedLatex || '').replace(/\s+/g, '').replace(/\+C$/i, '');
  if (gNorm && gNorm === eNorm) return true;
  let fn1, fn2;
  try {
    fn1 = KAVSolver.compileGeneralMathFn(String(gotLatex || '').replace(/\+\s*C\s*$/i, ''), vars);
    fn2 = KAVSolver.compileGeneralMathFn(String(expectedLatex || '').replace(/\+\s*C\s*$/i, ''), vars);
  } catch (_) {
    return false;
  }
  if (!fn1 || !fn2) return false;
  const pts = [1.3, 2.1, 3.7, 5.2];
  const diffs = [];
  for (const x of pts) {
    const env = { x, y: x, z: x, t: x, u: x, a: 2.3, b: 3.1, [variable]: x };
    const a = fn1(env);
    const b = fn2(env);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    diffs.push(a - b);
  }
  if (diffs.length < 2) return false;
  const base = diffs[0];
  return diffs.every((d) => Math.abs(d - base) < 1e-4 * Math.max(1, Math.abs(base)));
}

function verifyCase(item) {
  const info = {
    rawQuestionContent: item.content,
    plainText: item.content,
    widgetType: item.widgetType || 'expression',
    multipleSelect: Boolean(item.multipleSelect),
    hasPlusCOutside: item.hasPlusCOutside !== false,
    inputCount: item.inputCount || 1,
    graphAlts: item.graphAlts || [],
    candidates: [item.content],
    choices: Array.isArray(item.choices)
      ? item.choices.map((c, idx) => ({
          index: idx,
          content: c.content,
          latex: c.content,
          text: c.content
        }))
      : [],
    dropdownOptions: item.dropdownOptions || []
  };

  const plan = KAVSolver.solveFullQuestion(info, item.slug);
  if (!plan || !plan.ok) {
    return { pass: false, reason: 'Solver returned null/not ok' };
  }

  if (item.widgetType === 'radio') {
    const expectedIdxs = (item.choices || [])
      .map((c, i) => (c.correct ? i : -1))
      .filter((i) => i !== -1);
    if (item.multipleSelect) {
      const got = [...(plan.choiceIndices || (typeof plan.choiceIndex === 'number' ? [plan.choiceIndex] : []))].sort((a, b) => a - b);
      const exp = [...expectedIdxs].sort((a, b) => a - b);
      const ok = got.length === exp.length && got.every((v, i) => v === exp[i]);
      return { pass: ok, reason: ok ? '' : `Expected choices [${exp}], got [${got}]` };
    } else {
      const ok = expectedIdxs.includes(plan.choiceIndex);
      return { pass: ok, reason: ok ? '' : `Expected choice in [${expectedIdxs}], got ${plan.choiceIndex}` };
    }
  }

  if (item.widgetType === 'multi_widget') {
    const expInputs = item.verifiedInputs || [];
    const gotInputs = plan.inputs || [];
    if (gotInputs.length < expInputs.length) {
      return { pass: false, reason: `Expected ${expInputs.length} inputs, got ${gotInputs.length}` };
    }
    for (let i = 0; i < expInputs.length; i++) {
      const a = evalNumericStr(gotInputs[i]);
      const b = evalNumericStr(expInputs[i]);
      if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) > 1e-3) {
        return { pass: false, reason: `Input[${i}] expected ${expInputs[i]}, got ${gotInputs[i]}` };
      }
    }
    if (Array.isArray(item.verifiedChoiceIndices)) {
      const gotC = [...(plan.choiceIndices || (plan.choiceIndex >= 0 ? [plan.choiceIndex] : []))].sort((a, b) => a - b);
      const expC = [...item.verifiedChoiceIndices].sort((a, b) => a - b);
      const ok = gotC.length === expC.length && gotC.every((v, i) => v === expC[i]);
      return { pass: ok, reason: ok ? '' : `Expected radio [${expC}], got [${gotC}]` };
    }
    const expChoice = (item.choices || []).findIndex((c) => c.correct);
    if (expChoice !== -1) {
      const ok = plan.choiceIndex === expChoice || (Array.isArray(plan.choiceIndices) && plan.choiceIndices.includes(expChoice));
      return { pass: ok, reason: ok ? '' : `Expected radio ${expChoice}, got ${plan.choiceIndex}` };
    }
    return { pass: true };
  }

  // expression or numeric
  const expected = item.verifiedAnswer;
  const got = plan.latex || plan.plainNumeric || '';
  const varMatch = item.content.match(/\\,d([a-z])|\bd([a-z])\b/i);
  const variable = (varMatch && (varMatch[1] || varMatch[2])) || 'x';

  const gNum = evalNumericStr(got);
  const eNum = evalNumericStr(expected);
  if (Number.isFinite(gNum) && Number.isFinite(eNum)) {
    if (Math.abs(gNum - eNum) <= 0.015 * Math.max(1, Math.abs(eNum))) {
      return { pass: true };
    }
    return { pass: false, reason: `Numeric mismatch: expected ${expected} (${eNum}), got ${got} (${gNum})` };
  }

  if (areAntiderivativesEquivalent(got, expected, variable)) {
    return { pass: true };
  }
  return { pass: false, reason: `Expression mismatch: expected ${expected}, got ${got}` };
}

console.log(`=== Real Live KAV Toán 12 Benchmark (${dataset.length} questions across 25 exercises) ===`);
let passed = 0;
let failed = 0;
const bySlug = {};

for (const item of dataset) {
  const res = verifyCase(item);
  if (!bySlug[item.slug]) bySlug[item.slug] = { pass: 0, total: 0 };
  bySlug[item.slug].total++;
  if (res.pass) {
    passed++;
    bySlug[item.slug].pass++;
  } else {
    failed++;
    console.error(`  ❌ FAIL [${item.slug}] ${item.itemId}: ${res.reason}`);
  }
}

for (const [slug, stat] of Object.entries(bySlug)) {
  const icon = stat.pass === stat.total ? '✅' : '❌';
  console.log(`  ${icon} ${slug}: ${stat.pass}/${stat.total}`);
}

console.log(`\n=== Real KAV Toán 12 Summary: ${passed}/${dataset.length} (${Math.round((passed / dataset.length) * 100)}%) passed, ${failed} failed ===`);
assert.strictEqual(Object.keys(bySlug).length, 25, 'Must cover all 25 Toán 12 exercises');
assert.strictEqual(failed, 0, `Expected 100% pass (0 failures), got ${failed}`);
