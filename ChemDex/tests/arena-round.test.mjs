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
