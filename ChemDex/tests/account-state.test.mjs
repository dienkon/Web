import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const { outputFiles } = await build({ entryPoints: ["trung-tam/src/lib/accountState.ts"],
  bundle: true, format: "esm", write: false });
const { accountKey, readPostDraft, shouldCreatePost } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));

test("guest reading data and two accounts stay separate after signing out", () => {
  for (const key of ["bookmarks", "history", "chemdex:reading-progress:v1", "chem_dex_ai_sessions:v2"]) {
    const storage = new Map([[key, "legacy"], [accountKey(key, "A"), "A"]]);
    assert.equal(storage.get(accountKey(key, "B")), undefined);
    assert.equal(storage.get(accountKey(key, null)), "legacy");
    assert.equal(storage.get(accountKey(key, "A")), "A");
  }
});

test("restore only the intended draft, reject malformed and inaccessible storage", () => {
  const draft = { id: "01234567890123456789", text: "mock" };
  const storage = { getItem: key => key === accountKey("draft", "A") ? JSON.stringify(draft) : null };
  assert.deepEqual(readPostDraft(storage, accountKey("draft", "A")), draft);
  assert.equal(readPostDraft(storage, accountKey("draft", "B")), null);
  for (const getItem of [() => "{", () => { throw Error(); }, () => JSON.stringify({ ...draft, id: "a/b" })])
    assert.equal(readPostDraft({ getItem }, "key"), null);
});

test("lost acknowledgement cannot duplicate a post or overwrite replies", () => {
  let document;
  let writes = 0;
  for (let i = 0; i < 3; ++i) {
    if (shouldCreatePost(document, "A", "message")) {
      writes++;
      document = { authorId: "A", content: "message", comments: [] };
    }
    document.comments.push(i);
  }
  assert.equal(writes, 1);
  assert.deepEqual(document.comments, [0, 1, 2]);
  assert.throws(() => shouldCreatePost(document, "B", "message"));
  assert.throws(() => shouldCreatePost(document, "A", "modified"));
});
