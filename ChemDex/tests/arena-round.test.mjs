import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { isLinkableStudyEquation } from "../shared/chemistry/study-links.mjs";

async function bundled(entry, plugins = []) {
  const { outputFiles } = await build({ entryPoints: [entry], plugins, bundle: true, format: "esm", write: false });
  return import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
}

test("all 300 fill-in answers conserve atoms with the coefficients shown to players", async () => {
  const { FALLBACK_QUESTIONS } = await bundled("dau-truong/src/data/chemistryQuestions.ts");
  let count = 0;
  for (const rows of Object.values(FALLBACK_QUESTIONS.fill_blank)) {
    for (const q of rows) {
      const completed = q.equation.replace("___", q.acceptedAnswers[0]);
      assert.ok(q.explanation.includes(completed), completed);
      assert.ok(isLinkableStudyEquation(completed.replace(/->\s*\[[^\]]+\]/, "->")), completed);
      if (q.equation.includes("AgNO3") && /^(Zn|Fe) \+ 2 AgNO3/.test(q.equation))
        assert.equal(q.acceptedAnswers[0], "Ag");
      count++;
    }
  }
  assert.equal(count, 300);
});

const { canSubmitRound, submitOnce } = await bundled("dau-truong/src/features/gameplay/roundSubmission.ts", [{
  name: "local-room",
  setup(builder) {
    builder.onResolve({ filter: /firebase\/firestore|services\/firebase/ }, () => ({ path: "db", namespace: "fake" }));
    builder.onLoad({ filter: /.*/, namespace: "fake" }, () => ({
      contents: "export const db={}, doc=()=>({}), runTransaction=(_,callback)=>globalThis.fakeTransaction(callback);",
    }));
  },
}]);

const room = { id: "test", status: "roundActive", currentRound: 1, roundEndTime: 0,
  questions: [{ equation: "A" }], players: { me: { score: 0 } } };

test("a room rejects stale, expired and duplicate answers after reconnect", () => {
  assert.ok(canSubmitRound(room, room, "me", 10));
  for (const patch of [{ currentRound: 2 }, { status: "roundBreak" }, { questions: [{ equation: "B" }] },
    { players: {} }, { players: { me: { submittedRound: 1 } } }])
    assert.equal(canSubmitRound({ ...room, ...patch }, room, "me", 10), false);
  const expired = { ...room, roundEndTime: 9 };
  assert.equal(canSubmitRound(expired, expired, "me", 10), false);
});

test("two simultaneous answers, transaction contention and retry award one score", async t => {
  let live = structuredClone(room), version = 0;
  t.after(() => { delete globalThis.fakeTransaction; });
  globalThis.fakeTransaction = async callback => {
    for (let i = 0; i < 3; i++) {
      const seen = version, data = structuredClone(live);
      let pending;
      const result = await callback({ get: async () => ({ data: () => data }), update: (_, patch) => { pending = patch; } });
      if (version !== seen) continue;
      if (pending) {
        version++;
        live.players.me = pending;
      }
      return result;
    }
    throw Error("too many retries");
  };
  const send = () => submitOnce(room, "me", state => ({ submittedRound: 1, score: state.players.me.score + 5 }));
  const results = await Promise.all([send(), send()]);
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(await send(), false);
  assert.equal(live.players.me.score, 5);
  assert.equal(version, 1);
});

test('arena uses the reviewed experiments and budgets reading time including options', async () => {
  const { EXPERIMENT_LAB_DATA } = await bundled("dau-truong/src/data/chemistryPureGenerators.ts");
  const { generateClientQuestions } = await bundled("dau-truong/src/data/clientQuestionGenerator.ts");
  const { getRoomQuestionTimeLimit, calculateBreakDuration } = await bundled("dau-truong/src/config/gameConfig.ts");
  assert.equal(EXPERIMENT_LAB_DATA.length, 23);
  for (const item of EXPERIMENT_LAB_DATA) {
    assert.equal(new Set(item.options).size, 4);
    assert.ok(item.options.includes(item.answer));
    assert.doesNotMatch(item.answer, /NaHCO3|phẩy nhẹ/);
  }
  for (const level of ["easy", "medium", "hard"]) {
    const batch = generateClientQuestions("experiment_lab", level, 5, -1, true);
    assert.equal(new Set(batch.map(q => q.equation)).size, 5);
    for (const q of batch) {
      assert.ok(EXPERIMENT_LAB_DATA.some(item => item.difficulty === level && item.equation === q.equation && item.answer === q.options[q.correctIndex]));
      assert.equal(q.timeLimitSec, getRoomQuestionTimeLimit(q.mode, level, [q.equation,...q.options].join(" ")));
      assert.ok(q.timeLimitSec >= 45 && q.timeLimitSec <= 120);
    }
  }
  for (const seconds of [0, 30, 180]) {
    assert.equal(generateClientQuestions("balance", "hard", 1, seconds, true)[0].timeLimitSec, seconds);
  }
  assert.equal(calculateBreakDuration("Ngắn"), 8);
  assert.equal(calculateBreakDuration("dài ".repeat(100)), 25);
});

test("balance scoring restores 1st/2nd/3rd order, partial 50% streak-break, and unlimited practice rules", async () => {
  const { judge, scoreRound } = await bundled("dau-truong/src/features/gameplay/roundEngine.ts");
  const { cleanAndUpgradeQuestion } = await bundled("dau-truong/src/data/questionCleaner.ts");
  const q = { mode: "balance", equation: "__ NH3 + __ O2 -> __ NO + __ H2O", answers: [4, 5, 4, 6], timeLimitSec: 60 };

  assert.deepEqual(judge(q, "4 5 4 6"), { correct: true, partial: false });
  assert.deepEqual(judge(q, "8 10 8 12"), { correct: true, partial: true });
  assert.deepEqual(judge(q, "2 5 4 6"), { correct: false, partial: false });
  assert.deepEqual(judge(q, "0 5 4 6"), { correct: false, partial: false });

  // 3-player room with 5 rounds => base = max(2, 10/5) = 2.0
  const now = 100_000;
  const room = {
    id: "TEST01",
    totalRounds: 5,
    currentRound: 1,
    roundEndTime: now + 60_000, // 100% time left
    players: {
      p1: { score: 0, streak: 2, submittedRound: 0 },
      p2: { score: 0, streak: 1, submittedRound: 0 },
      p3: { score: 0, streak: 3, submittedRound: 0 },
    },
  };
  const r1 = scoreRound(room, "p1", q, "4 5 4 6", now);
  assert.equal(r1.lastPoints, 2.6); // 2 + 2*0.3*1
  assert.equal(r1.streak, 3);
  Object.assign(room.players.p1, r1);

  const r2 = scoreRound(room, "p2", q, "8 10 8 12", now);
  assert.equal(r2.lastPoints, 1); // 2nd gets base 2.0 * 0.5 partial = 1.0
  assert.equal(r2.streak, 0); // partial breaks streak
  assert.equal(r2.lastPartial, true);
  Object.assign(room.players.p2, r2);

  const r3 = scoreRound(room, "p3", q, "4 5 4 6", now);
  assert.equal(r3.lastPoints, 1.6); // 3rd gets 80% of base = 1.6
  assert.equal(r3.streak, 4);

  // Unlimited solo practice => no speed bonus (flat base = 2.0)
  const soloRoom = {
    id: "solo",
    totalRounds: 5,
    currentRound: 1,
    roundEndTime: 0,
    players: { solo: { score: 0, streak: 0, submittedRound: 0 } },
  };
  const rSolo = scoreRound(soloRoom, "solo", { ...q, timeLimitSec: 0 }, "4 5 4 6", now);
  assert.equal(rSolo.lastPoints, 2);

  // Expanded balance question without __ gets normalized cleanly
  const cleaned = cleanAndUpgradeQuestion(
    { mode: "balance", equation: "Fe + O2 -> Fe3O4", coefficients: [3, 2, 1], acceptedAnswers: ["3 : 2 : 1"] },
    "balance",
    "easy",
  );
  assert.equal(cleaned.equation.split(/_{2,}/).length - 1, 3);
  assert.deepEqual(cleaned.answers, [3, 2, 1]);
});

test("100% of Arena FALLBACK_QUESTIONS.balance (308) and EXPANDED_QUESTIONS balance equations conserve atoms with primitive GCD = 1", async () => {
  const { FALLBACK_QUESTIONS } = await bundled("dau-truong/src/data/chemistryQuestions.ts");
  const { EXPANDED_QUESTIONS } = await bundled("dau-truong/src/data/expandedQuestionBank.ts");
  const { cleanAndUpgradeQuestion } = await bundled("dau-truong/src/data/questionCleaner.ts");
  const { atomBalance, gcd } = await import("../shared/chemistry/formula.mjs");

  const allBalance = [
    ...Object.values(FALLBACK_QUESTIONS.balance).flat(),
    ...EXPANDED_QUESTIONS.filter((q) => q.mode === "balance"),
  ];
  assert.ok(allBalance.length >= 328, `expected >= 328 balance questions, got ${allBalance.length}`);

  for (const raw of allBalance) {
    const q = cleanAndUpgradeQuestion(raw, "balance", raw.difficulty || "medium");
    const cleanEq = q.equation.replace(/->\s*\[[^\]]*\]/g, "->").replace(/<=>\s*\[[^\]]*\]/g, "->");
    const [lhsRaw, rhsRaw] = cleanEq.split(/->|⇌|<=>/);
    const lTerms = lhsRaw.split("+").map((s) => s.replace(/_{2,}/g, "").trim()).filter(Boolean);
    const rTerms = rhsRaw.split("+").map((s) => s.replace(/_{2,}/g, "").trim()).filter(Boolean);
    const slots = (q.equation.match(/_{2,}/g) || []).length;
    assert.equal(slots, lTerms.length + rTerms.length, `slot mismatch: ${q.equation}`);
    assert.equal(q.answers.length, slots, `answers length mismatch: ${q.equation}`);
    assert.equal(q.answers.reduce((a, b) => gcd(a, b), q.answers[0]), 1, `non-primitive coefficients: ${q.equation} -> ${q.answers}`);
    const diff = atomBalance(
      lTerms.map((f, i) => ({ formula: f, coefficient: q.answers[i] })),
      rTerms.map((f, i) => ({ formula: f, coefficient: q.answers[lTerms.length + i] })),
    );
    assert.deepEqual(diff, {}, `atom imbalance for ${q.equation} with ${q.answers}: ${JSON.stringify(diff)}`);
  }
});
