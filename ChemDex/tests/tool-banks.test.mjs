import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {
  dictionary,
  lookup,
} from "../tien-ich/tra-cuu/doc-danh-phap/dictionary.mjs";
import {
  createCatalogIndex,
  analyzeChain,
} from "../shared/chemistry/reaction-catalog.mjs";
import { parseFormula } from "../shared/chemistry/formula.mjs";
const json = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
const catalog = json("shared/reaction-catalog.generated.json");
test("all indexed three-step paths resolve to the same three catalog equations", () => {
  const index = createCatalogIndex(catalog);
  const data = json("shared/reaction-chains.generated.json");
  assert.equal(data.chains.length, data.count);
  assert.ok(data.count >= 5740);
  for (const chain of data.chains) {
    assert.equal(chain.substances.length, 4);
    assert.equal(new Set(chain.substances).size, 4);
    const result = analyzeChain(index, chain.substances);
    assert.equal(result.status, "found", chain.id);
    assert.deepEqual(
      result.steps.map((x) => x.reactionId),
      chain.reactionIds,
      chain.id,
    );
  }
});
test("bilingual dictionary, hydrates, charges, aliases and structural ambiguity", async () => {
  const dir = "tien-ich/tra-cuu/doc-danh-phap/";
  globalThis.window = {};
  await import("../" + dir + "engine.js");
  const rows = dictionary(
    json(dir + "names.json"),
    json("shared/elements.json"),
    json("shared/ionic-components.generated.json").entries,
    json("shared/molecular-isomers.json"),
    window.NomenclatureEngine,
    json("shared/structure-catalog.generated.json"),
  );
  delete globalThis.window;
  assert.ok(new Set(rows.map(r => r.formula)).size >= 900);
  assert.deepEqual(lookup(rows, "H2O").map(r => r.name), ["water"]);
  assert.equal(lookup(rows, "bạc iođat")[0].formula, "AgIO3");
  for (const [q, f] of [
    ["thuoc tim", "KMnO4"],
    ["Nước vôi trong", "Ca(OH)2"],
    ["iron(III) chloride", "FeCl3"],
    ["sat(II) clorua", "FeCl2"],
    ["phèn chua", "KAl(SO4)2·12H2O"],
    ["CO", "CO"],
    ["Co", "Co"],
    ["CuSO₄.5H₂O", "CuSO4·5H2O"],
  ]) {
    assert.deepEqual(
      lookup(rows, q).map((x) => x.formula),
      [f],
      q,
    );
  }
  assert.deepEqual(lookup(rows, "Na2Cl"), []);
  assert.equal(lookup(rows, "sat III clorua")[0].formula, "FeCl3");
  assert.deepEqual(
    lookup(rows, "C2H6O").map((x) => x.name),
    ["ethanol", "methoxymethane"],
  );
  for (const x of rows.filter((x) => x.sum))
    assert.deepEqual(
      parseFormula(x.sum),
      parseFormula(x.formula.replace(/[=≡]/g, "")),
    );
});
test("every bank has searchable rows, valid bindings and finite parameters", async () => {
  const banks = fs.globSync("tien-ich/*/*/bank.mjs");
  assert.equal(banks.length, 19);
  for (const path of banks) {
    const page = fs.readFileSync(path.replace("bank.mjs", "Page.jsx"), "utf8");
    const { rows, description, title } = await import(
      "../" + path.replaceAll("\\", "/")
    );
    assert.ok(title && description && rows.length > 10, path);
    for (const row of rows) {
      assert.ok(row.title && row.detail && row.group, path);
      assert.doesNotMatch(row.detail, /\b(?:undefined|Infinity|NaN)\b/);
      for (const [id, v] of Object.entries(row.values || {})) {
        assert.ok(page.includes('id="' + id + '"'), path + " " + id);
        if (typeof v === "number") assert.ok(Number.isFinite(v));
      }
      if (row.tab)
        assert.ok(page.includes('data-target="' + row.tab + '"'), path);
      if (row.action)
        assert.ok(page.includes('data-action="' + row.action + '"'), path);
      if (row.radio)
        assert.ok(page.includes('name="' + row.radio[0] + '"'), path);
    }
  }
});

test("bank search ranks exact precipitates before substring matches in reagents", async () => {
  const { indexBank, searchBank } = await import("../src/bank-search.mjs");
  const { rows } = await import("../tien-ich/tra-cuu/tinh-tan/bank.mjs");
  const index = indexBank(rows);
  const chloride = searchBank(index, "AgCl");
  assert.equal(chloride[0].group, "AgCl");
  assert.match(chloride[0].title, /AgCl\(s\)/);
  assert.ok(chloride.some(r => r.group !== "AgCl" && r.title.includes("AgClO3")));
  assert.equal(searchBank(index, "Ag₂CO₃")[0].group, "Ag2CO3");
  const filtered = searchBank(index, "AgCl", "Ag2CO3");
  assert.ok(filtered.length > 0 && filtered.every(r => r.group === "Ag2CO3"));
  assert.deepEqual(searchBank(index, " no_such_chemical "), []);
  assert.deepEqual(searchBank(index, ""), rows);
});

test("bank search retains formula case for ranking, accents and multi-word filters", async () => {
  const { indexBank, searchBank } = await import("../src/bank-search.mjs");
  const index = indexBank([
    { title: "CO2(g)", group: "Khí", detail: "carbon dioxide" },
    { title: "Co", group: "Kim loại", detail: "cobalt" },
    { title: "CO", group: "Khí", detail: "carbon monoxide" },
    { title: "AgClO3", group: "Muối", detail: "trắng" },
    { title: "AgCl(s)", group: "Muối", detail: "trắng" },
  ]);
  assert.equal(searchBank(index, "CO")[0].title, "CO");
  assert.equal(searchBank(index, "Co")[0].title, "Co");
  assert.equal(searchBank(index, "AgCl trang")[0].title, "AgCl(s)");
  assert.equal(searchBank(index, "KHÍ co₂")[0].title, "CO2(g)");
  assert.deepEqual(searchBank(index, "(+["), []);
});
