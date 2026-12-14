import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { cachedBuild, fingerprint, apps } from "../scripts/projects.mjs";

test("changing content, losing output or forcing a build invalidates reuse", async (t) => {
  const parent = path.resolve(".cache/tests");
  fs.mkdirSync(parent, { recursive: true });
  const dir = fs.mkdtempSync(path.join(parent, "build-cache-"));
  const id = path.basename(dir);
  const source = path.join(dir, "src/data/docs/lesson/index.json");
  fs.mkdirSync(path.dirname(source), { recursive: true });
  const output = path.join(dir, "dist");
  const bundle = path.join(output, "bundle.js");
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(path.join(".cache/build", id + ".json"), { force: true });
  });
  let runs = 0;
  const build = (force = false) =>
    cachedBuild(
      id,
      fingerprint([path.join(dir, "src")]),
      output,
      () => {
        runs++;
        fs.mkdirSync(output, { recursive: true });
        fs.copyFileSync(source, bundle);
      },
      force,
    );
  fs.writeFileSync(source, "one");
  await build();
  await build();
  assert.equal(runs, 1);
  fs.writeFileSync(source, "two");
  await build();
  assert.equal(fs.readFileSync(bundle, "utf8"), "two");
  fs.unlinkSync(bundle);
  await build();
  assert.equal(runs, 3);
  await build(true);
  assert.equal(runs, 4);
});

test("every React app has a distinct cache directory", () => {
  for (const [name, dir] of Object.entries(apps)) {
    assert.ok(
      fs
        .readFileSync(dir + "/vite.config.ts", "utf8")
        .includes(".cache/vite/" + name + '"'),
      dir,
    );
  }
});
