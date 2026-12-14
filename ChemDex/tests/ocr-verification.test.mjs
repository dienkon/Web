import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { conservedEquation, verifiedAnswer } from "../shared/chemistry/ocr-verification.mjs";

const { outputFiles } = await build({
  entryPoints: ["tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/src/utils/verification.ts"],
  bundle: true, format: "esm", write: false,
});
const { mergeVerification, recheck } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));
const local = { finalEquation: "H2 + O2 -> H2O", finalIsBalanced: true,
  confidence: { overall: 70 }, correctionsMade: [] };

test("OCR verifies atom counts, positive coefficients and charge", () => {
  for (const eq of ["2H₂ + O₂ → 2H₂O", "Ag^+ + Cl^- -> AgCl", "NaOH + HCl = NaCl + H2O"])
    assert.equal(conservedEquation(eq), true, eq);
  for (const eq of ["H2 + O2 -> H2O", "Ag^+ + Cl^- -> AgCl^-", "0H2 -> 0H2",
    "H2 + O2", "Fe -> Xx", "H2 -> ?", "NaN", null, {}])
    assert.equal(conservedEquation(eq), false, String(eq));
});
test("stale history and fallback text cannot certify unbalanced input", () => {
  assert.equal(recheck(local).finalIsBalanced, false);
  for (const response of [null, {}, { balancedEquation: local.finalEquation },
    { source: "fallback", balancedEquation: "2H2 + O2 -> 2H2O" }]) {
    const result = mergeVerification(local, response);
    assert.equal(result.finalIsBalanced, false);
    assert.equal(result.geminiVerified, null);
    assert.equal(result.finalEquation, local.finalEquation);
  }
});
test("AI confidence zero is preserved and missing evidence is not invented", () => {
  const balancedEquation = "2H2 + O2 -> 2H2O";
  for (const [confidence, expected] of [[0, 0], [100, 80], [-5, 0], [null, null], [undefined, null]]) {
    const result = mergeVerification(local, { balancedEquation, confidence });
    assert.equal(result.finalIsBalanced, true);
    assert.equal(result.confidence.gemini, expected);
  }
  assert.equal(verifiedAnswer({ source: "fallback", balancedEquation: local.finalEquation }).balancedEquation, null);
});

test("OCR keeps the identities and direction of the original equation", () => {
  for (const balancedEquation of ["2H2O -> 2H2 + O2", "C + O2 -> CO2", "2H2 + O2 -> 2H2O(g)"]) {
    const result = mergeVerification(local, { balancedEquation });
    assert.equal(result.conflictingProposal, balancedEquation);
    assert.equal(result.finalEquation, local.finalEquation);
    assert.equal(result.finalIsBalanced, false);
    assert.equal(result.geminiVerified, null);
  }
  assert.equal(mergeVerification(local, { balancedEquation: "O₂+2H₂→2H₂O" }).verificationSource, "ai");
  assert.equal(recheck({ ...local, geminiVerified: { balancedEquation: "C + O2 -> CO2" } }).geminiVerified, null);
  assert.ok(conservedEquation("Fe^3++3Cl^-→FeCl3"));
  assert.ok(conservedEquation("Fe^3+→Fe^3+"));
  assert.ok(!conservedEquation("Fe^3+→Fe^2+"));
  assert.ok(!conservedEquation("Fe^0+→Fe"));
});

test("AI explanations and conditions contain only displayable text", () => {
  const result = verifiedAnswer({ reasoning: {}, arrowConditions: ["heat", 2], productsPredicted: [{}, "H2O"] });
  assert.equal(result.reasoning, "");
  assert.deepEqual(result.arrowConditions, ["heat"]);
  assert.deepEqual(result.productsPredicted, ["H2O"]);
});
