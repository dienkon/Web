import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("anonymized KHKT survey summary preserves exact verified sample and metrics", () => {
  const summary = JSON.parse(
    fs.readFileSync("docs/khao-sat-khkt-2026-11-21/summary.json", "utf8"),
  );
  assert.equal(summary.validResponses, 89);
  assert.equal(summary.rawRecords, 91);
  assert.equal(summary.demographics.mobileSharePct, 92.1);
  assert.equal(summary.anonymized, true);
  assert.ok(fs.existsSync("docs/khao-sat-khkt-2026-11-21/README.md"));
});

test("element-mnemonics.json covers all 118 IUPAC elements with IPA, mnemonics, and tier labels", () => {
  const mnemonics = JSON.parse(
    fs.readFileSync("shared/element-mnemonics.json", "utf8"),
  );
  const elements = JSON.parse(fs.readFileSync("shared/elements.json", "utf8"));
  assert.equal(Object.keys(mnemonics).length, 118);
  for (const el of elements) {
    const entry = mnemonics[el.symbol];
    assert.ok(entry, `Missing mnemonic entry for ${el.symbol}`);
    assert.equal(entry.z, el.z);
    assert.ok(entry.iupac && entry.iupac.length > 0);
    assert.ok(entry.ipa && entry.ipa.startsWith("/"), `Missing IPA for ${el.symbol}`);
    assert.ok(entry.mnemonic && entry.mnemonic.length > 10);
    assert.ok(entry.everyday && entry.everyday.length > 5);
    assert.ok(["gdpt2018", "extended"].includes(entry.tier));
  }
});

test("study-gdpt2018.json provides valid MOET True/False 4-statement and Short Answer items", () => {
  const gdpt = JSON.parse(
    fs.readFileSync("shared/study-gdpt2018.json", "utf8"),
  );
  assert.ok(Array.isArray(gdpt.trueFalse) && gdpt.trueFalse.length >= 12);
  assert.ok(Array.isArray(gdpt.shortAnswer) && gdpt.shortAnswer.length >= 15);
  for (const q of gdpt.trueFalse) {
    assert.equal(q.statements.length, 4, `${q.id} must have 4 statements`);
    assert.ok([10, 11, 12].includes(q.grade));
    for (const st of q.statements) {
      assert.equal(typeof st.answer, "boolean");
      assert.ok(st.explanation && st.explanation.length > 10);
    }
  }
  for (const q of gdpt.shortAnswer) {
    assert.ok([10, 11, 12].includes(q.grade));
    assert.ok(String(q.answer).length > 0 && String(q.answer).length <= 6);
    assert.ok(q.solution && q.solution.length > 10);
  }
});

test("PWA manifest, service worker, and new survey-driven tools exist and contain zero unsafe explosive recipes", () => {
  const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
  assert.equal(manifest.start_url, "/");
  assert.ok(fs.existsSync("sw.js"));
  assert.ok(fs.existsSync("tien-ich/phuong-trinh/bao-toan-electron/index.html"));
  assert.ok(fs.existsSync("tien-ich/hoa-ly/pho-ir-ms/index.html"));
  assert.ok(fs.existsSync("platform/molecule-builder.js"));
  assert.ok(fs.existsSync("lab-safety/src/data/labRescueScenarios.ts"));
  assert.ok(fs.existsSync("lab-safety/src/data/incompatibleChemicals.ts"));
  assert.ok(fs.existsSync("lab-2d/src/data/unknownChallenges.ts"));
  assert.ok(fs.existsSync("trung-tam/src/components/ArticleQuickQuiz.tsx"));

  // Safety guard: ensure incompatible chemicals guide never gives bomb/explosive recipes
  const incompat = fs.readFileSync("lab-safety/src/data/incompatibleChemicals.ts", "utf8");
  assert.ok(!/bom nguyên tử|chế tạo thuốc nổ|tỉ lệ thuốc nổ/i.test(incompat));
});
