import test from "node:test";
import assert from "node:assert/strict";
import { composition, esters, possibleSeries } from "../src/composition.mjs";
import { parseFormula } from "../shared/chemistry/formula.mjs";

test("hydrate, case, unsupported elements and malformed formulas", () => {
  assert.equal(composition("H₂O").total, 18.015);
  assert.notEqual(composition("CO").total, composition("Co").total);
  const hydrate = composition("CuSO4·5H2O");
  assert.deepEqual(
    hydrate.atoms.map((x) => x.count),
    [1, 1, 9, 10],
  );
  assert.ok(
    Math.abs(hydrate.atoms.reduce((n, x) => n + x.percent, 0) - 100) < 1e-8,
  );
  for (const f of [
    "Xx",
    "Tc",
    "Og",
    "(H2",
    "H0",
    "H2O·0H2O",
    "H·99999999999999H",
  ])
    assert.equal(composition(f), null);
});
test("each linear ester has a distinct condensed formula and correct atom counts", () => {
  const models = Array.from(esters());
  assert.equal(new Set(models.map((x) => x.condensed)).size, 10000);
  assert.equal(models.filter((x) => x.formula === "C4H8O2").length, 3);
  for (const x of models)
    assert.deepEqual(parseFormula(x.condensed), parseFormula(x.formula));
});

test("molecular formula matches families without asserting one structure", () => {
  const options = (f) => possibleSeries(composition(f)).map((x) => x.name);
  assert.deepEqual(options("C4H8O2"), ["Axit cacboxylic", "Este"]);
  assert.deepEqual(options("CH3CHO"), ["Anđehit"]);
  assert.deepEqual(options("CH3COCH3"), ["Anđehit", "Xeton"]);
  assert.deepEqual(options("CH3Cl"), []);
});

test("solutes preserve atom counts, source and neutral formula independently of lab names", async () => {
  const { generateStructure } =
    await import("../shared/chemistry/structure-generator.mjs");
  const { default: report } = await import(
    "../shared/structure-generation-report.json",
    { with: { type: "json" } }
  );
  for (const [name, formula] of [
    ["SDS", "C12H25NaO4S"],
    ["Luminol", "C8H7N3O2"],
  ]) {
    const record = report.solutes.find((x) => x.aliases.includes(name));
    assert.equal(record.formula, formula);
    assert.ok(
      record.identitySource.startsWith(
        "https://pubchem.ncbi.nlm.nih.gov/compound/",
      ),
    );
    const counts = {};
    for (const atom of generateStructure(record).atoms)
      counts[atom.elem] = (counts[atom.elem] ?? 0) + 1;
    assert.deepEqual(counts, parseFormula(formula));
  }
});

test("offline catalog preserves atom counts, ion charge and computable molar masses", async () => {
  const { atomBalance } = await import("../shared/chemistry/formula.mjs");
  const { default: catalog } = await import(
    "../shared/reaction-catalog.generated.json",
    { with: { type: "json" } }
  );
  assert.equal(catalog.entries.length, catalog.count);
  for (const entry of catalog.entries) {
    for (const item of [...entry.reactants, ...entry.products]) {
      assert.ok(
        Number.isSafeInteger(item.coefficient) && item.coefficient > 0,
        entry.id,
      );
    }
    assert.deepEqual(
      atomBalance(entry.reactants, entry.products),
      {},
      entry.equation,
    );
  }
  for (const item of catalog.species) {
    assert.ok(composition(item.formula)?.total > 0, item.formula);
    if (!item.ions?.length) continue;
    assert.equal(
      item.ions.reduce((total, ion) => total + ion.charge * ion.count, 0),
      0,
      item.formula,
    );
    assert.deepEqual(
      atomBalance(
        [{ formula: item.formula, coefficient: 1 }],
        item.ions.map((x) => ({ formula: x.formula, coefficient: x.count })),
      ),
      {},
      item.formula,
    );
  }
});
