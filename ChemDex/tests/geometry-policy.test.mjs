import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { geometryPolicy } from "../shared/chemistry/geometry-policy.mjs";
import { generateStructure } from "../shared/chemistry/structure-generator.mjs";

const read = name => JSON.parse(fs.readFileSync("shared/" + name + ".json", "utf8"));
const index = new Map(read("structure-catalog.generated").map(r => [r.id, r]));
const lab = read("lab-structure-coverage");

test("every lab identity describes its actual geometry and its fallback", () => {
  assert.equal(new Set(lab.map(item => item.chemicalId)).size, 95);
  for (const { chemicalId } of lab) {
    const record = index.get(chemicalId);
    assert.ok(record, chemicalId);
    const fallback = generateStructure(record);
    const policy = geometryPolicy(record, fallback);
    assert.notEqual(policy.measure, "model", chemicalId);
    assert.equal(policy.source, null);
    if (record.material || ["atom", "composition"].includes(fallback.mode)) assert.equal(policy.measure, "none");
    else if (fallback.componentLayout) assert.equal(policy.measure, "within-group");
    else assert.ok(["illustrative", "none"].includes(policy.measure), chemicalId);
    if (record.structure?.dimension === "3d") {
      const loaded = geometryPolicy(record, {});
      assert.equal(loaded.source, record.structure.source);
      assert.equal(loaded.measure, "model");
      assert.ok(loaded.provenance, chemicalId);
    }
  }
});
