import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../js/data-editor/state.js";
import { draftManager } from "../js/data-editor/draft-manager.js";

test("draft recovery uses the editable map, preserves other tabs and handles blocked storage", t => {
  const data = new Map();
  const restore = {}, discard = {};
  const banner = { remove() {}, querySelector: id => id.includes("restore") ? restore : discard };
  const container = { querySelector: () => null, insertBefore() {}, appendChild() {} };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    setItem: (k,v) => data.set(k,v), getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k),
  }});
  globalThis.document = { createElement: () => banner, getElementById: () => container };
  t.mock.method(globalThis, "setTimeout", () => 0);
  t.after(() => {
    delete globalThis.document;
    delete globalThis.localStorage;
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
  });
  const saved = { timestamp: 1, data: { name: "draft" }, symbol: "CU" };
  data.set("chemdex_draft_CU", JSON.stringify(saved));
  state.setInitialElementData("Cu", { name: "original" });
  state.setInitialElementData("Fe", { name: "initial" });
  state.setWorkingCopyDirect("Fe", { name: "updated" });
  state.cancelChanges("Fe");
  assert.equal(draftManager.hasDraft("Fe"), false);
  assert.deepEqual(draftManager.getDraft("Cu"), saved);
  draftManager.checkAndRenderRecoveryBanner("Cu", container);
  restore.onclick();
  assert.deepEqual(state.getWorkingCopy("Cu"), saved.data);
  assert.equal(state.isDirty("Cu"), true);
  const otherTab = JSON.stringify({ ...saved, timestamp: 2 });
  data.set("chemdex_draft_CU", otherTab);
  state.setWorkingCopyDirect("Cu", { name: "latest" });
  assert.equal(data.get("chemdex_draft_CU"), otherTab);
  state.cancelChanges("Cu");
  assert.equal(data.get("chemdex_draft_CU"), otherTab);
  state.setWorkingCopyDirect("Fe", { name: "submitted" });
  const submitted = structuredClone(state.getWorkingCopy("Fe"));
  state.setWorkingCopyDirect("Fe", { name: "changed while waiting" });
  state.markSaved("Fe", submitted);
  assert.equal(state.isDirty("Fe"), true);
  assert.equal(state.getWorkingCopy("Fe").name, "changed while waiting");
  assert.equal(JSON.parse(data.get("chemdex_draft_FE")).data.name, "changed while waiting");
  state.cancelChanges("Fe");
  assert.deepEqual(state.getWorkingCopy("Fe"), submitted);
  assert.equal(data.has("chemdex_draft_FE"), false);
  localStorage.setItem = () => { throw new Error("quota"); };
  state.setWorkingCopyDirect("Fe", { name: "kept" });
  assert.equal(state.getWorkingCopy("Fe").name, "kept");
  assert.equal(state.isDirty("Fe"), true);
  assert.ok(draftManager.warned.has("FE"));
});
