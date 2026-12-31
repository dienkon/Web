import { it, expect } from "vitest";
import {
  practicals,
  practicalKeys,
  type PracticalKey,
} from "../src/data/schoolPracticals";
import { benchExperiments } from "../src/data/knttBench";
import {
  advanceRun,
  observe,
  playRun,
  seekRun,
  startRun,
  switchRun,
} from "../src/engine/schoolPractical";
function at(k: PracticalKey, t = practicals[k].actions.length, option = true) {
  return observe(seekRun(startRun(k, option), t));
}
function one(k: PracticalKey, t?: number, i = 0, option = true) {
  return at(k, t, option).samples[i];
}
it("maps all 26 independent activities including two pairs on one page", () => {
  expect(practicalKeys).toHaveLength(26);
  expect(benchExperiments.filter((row) => row.practical)).toHaveLength(26);
  for (const [grade, p] of [
    [11, 68],
    [12, 30],
  ])
    expect(
      benchExperiments.filter(
        (row) => row.grade === grade && row.page === p && row.practical,
      ),
    ).toHaveLength(2);
});
it.each(practicalKeys)(
  "checks every stage, both settings and direct seeking in %s",
  (key) => {
    const data = practicals[key];
    const n = data.actions.length;
    const run = startRun(key);
    const manual = advanceRun(playRun(run), 100);
    expect(manual.cursor).toBe(1);
    expect(advanceRun(manual, 1)).toBe(manual);
    expect(seekRun(run, -1).cursor).toBe(0);
    expect(seekRun(run, 500).cursor).toBe(n);
    expect(switchRun(manual, false).option).toBe(false);
    for (const on of data.variable ? [true, false] : [true]) {
      let automatic = playRun(startRun(key, on), true);
      for (let i = 0; i < 180; i++) automatic = advanceRun(automatic, 0.1);
      expect(automatic.cursor).toBe(n);
      expect(observe(automatic)).toEqual(at(key, n, on));
      for (let t = 0; t <= n; t += 0.125) {
        const state = at(key, t, on);
        expect(state.samples.length).toBeGreaterThan(0);
        for (const s of state.samples) {
          expect(s.fill).toBeGreaterThanOrEqual(0);
          expect(s.fill + (s.top?.height ?? 0)).toBeLessThanOrEqual(1);
          expect(s.color).toMatch(/^#[a-f0-9]{6}$/i);
          for (const value of [
            s.gas,
            s.opacity,
            s.foam,
            s.glow,
            s.flame,
            s.top?.height,
            s.particles?.amount,
            s.particles?.settled,
          ]) {
            if (value !== undefined)
              expect(value >= 0 && value <= 1 && Number.isFinite(value)).toBe(
                true,
              );
          }
        }
      }
    }
  },
);
it("chlorine requires wet paper", () => {
  const end = at("chlorine").samples;
  expect(end[0].paper).toBe(one("chlorine", 0).paper);
  expect(end[1].paper).toBe("#ffffff");
  expect(one("chlorine", 2, 1, false).paper).toBe(end[0].paper);
});
it("soil keeps insoluble sediment out of the pH sample", () => {
  expect(at("soil", 2).reading).not.toContain("4,52");
  expect(at("soil").reading).toContain("4,52");
  expect(one("soil", 3, 1).particles).toBeUndefined();
  expect(one("soil", 3, 1).fill).toBeCloseTo(one("soil", 0).fill);
});
it("cabbage distinguishes acidic, neutral and mildly alkaline samples", () => {
  expect(at("cabbage").samples.map((s) => s.color)).toEqual([
    "#d71964",
    "#7037a8",
    "#1b80b0",
  ]);
  expect(one("cabbage", 2, 2, false).color).toBe(one("cabbage", 2, 1).color);
});
it("distillation preserves the two components and enriches the first fraction", () => {
  const a = at("distill", 3),
    b = at("distill", 4);
  expect(a.ethanol! / a.distillate!).toBeGreaterThan(
    b.ethanol! / b.distillate!,
  );
  expect(b.ethanol! / b.distillate!).toBeGreaterThan(0.15);
  expect(b.distillate! - b.ethanol!).toBeGreaterThan(0);
  expect(b.samples[0].fill + b.samples[1].fill).toBeCloseTo(
    one("distill", 0).fill,
  );
});
it("carotene moves to top, tap removes water first", () => {
  expect(one("carrot", 1).top!.color).not.toEqual(one("carrot", 3).top!.color);
  expect(one("carrot").top!.height).toBe(one("carrot", 1).top!.height);
  expect(one("carrot", 4, 1).fill).toBe(one("carrot", 1).fill);
});
it("sugar only crystallizes after sufficient concentration", () => {
  expect(one("sugar", 2).particles!.amount).toBe(0);
  expect(one("sugar", 4, 0, false).particles!.amount).toBe(0);
  expect(one("sugar").particles!.kind).toBe("crystal");
  expect(one("sugar").fill).toBeGreaterThan(0);
});
it("column separates bands before collection", () => {
  const [fast, slow] = at("column", 2).bands!;
  expect(fast).toBeGreaterThan(slow);
  expect(fast).toBeLessThan(1);
  expect(one("column", 3).fill).toBeGreaterThan(0);
  expect(one("column", 3, 1).fill).toBe(0);
  expect(one("column", 5, 1).fill).toBeGreaterThan(0);
});
it("hexane consumes fuel, soot depends on oxygen", () => {
  expect(one("hexane", 1).flame).toBeGreaterThan(0);
  expect(one("hexane").fill).toBe(0);
  expect(one("hexane").particles!.amount).toBe(0);
  expect(one("hexane", 3, 0, false).particles!.amount).toBeGreaterThan(0);
});
it("nitrobenzene drains below wash water", () => {
  expect(one("nitrobenzene", 2).fill).toBeCloseTo(
    one("nitrobenzene", 3, 1).fill,
  );
  expect(one("nitrobenzene", 2).top!.height).toBe(
    one("nitrobenzene").top!.height,
  );
});
it("photochemical addition leaves white wall deposits only under light", () => {
  expect(one("addition").gas).toBe(0);
  expect(one("addition").particles!.color).toBe("#fffefa");
  expect(one("addition", 2, 0, false).particles!.amount).toBe(0);
});
it("only warm toluene decolorizes acidified permanganate", () => {
  expect(one("arene", 3, 1).color).not.toBe(one("arene").color);
  expect(one("arene", 3, 1, false).color).toBe(one("arene").color);
});
it("bromoethane gives cream AgBr only at the final assay", () => {
  expect(one("bromide", 4, 2).particles!.amount).toBe(0);
  expect(one("bromide", 5, 2).particles!.color).toBe("#ffe58b");
  expect(one("bromide", 5, 0).particles).toBeUndefined();
});
it("picric acid sample shows yellow crystals", () =>
  expect(one("phenol").particles).toMatchObject({
    color: "#ffcc00",
    kind: "crystal",
    amount: 1,
  }));
it("salting out leaves a floating soap layer", () => {
  expect(one("soap", 3, 0, false).top!.height).toBe(0);
  expect(one("soap", 3).top!.height).toBeGreaterThan(0);
});
it("hydrolyzed cellulose gives CO2 during neutralization then brick red cuprous oxide", () => {
  expect(one("hydrolysis", 1.5).foam).toBeGreaterThan(0);
  expect(one("hydrolysis", 3).particles!.amount).toBe(0);
  expect(one("hydrolysis").particles).toMatchObject({
    color: "#b53f18",
    settled: 1,
  });
});
it("cellulose nitrate display consumes the initial fiber in one transient event", () => {
  expect(one("nitrate", 1.5).flame).toBeGreaterThan(0.99);
  expect(one("nitrate").particles!.amount).toBe(0);
  expect(one("nitrate").flame).toBeLessThan(0.001);
});
it("Schweizer dissolves cellulose, deep blue remains", () => {
  expect(one("schweizer", 2).particles!.amount).toBe(1);
  expect(one("schweizer").particles!.amount).toBe(0);
  expect(one("schweizer").color).toBe("#102dc0");
});
it("biuret water blank has no purple complex", () => {
  expect(one("biuret", 3, 1).color).toBe("#7935a4");
  expect(one("biuret", 3, 1, false).color).toBe(one("biuret").color);
});
it("heat coagulation and xanthoprotein have different colors", () => {
  expect(one("protein").particles!.color).toBe("#fff9e8");
  expect(one("protein", 2, 1).particles!.color).toBe("#ffce27");
});
it("Daniell cell needs bridge and load for visible deposition", () => {
  expect(at("daniell", 2).volts).toBeCloseTo(1.1);
  expect(at("daniell", 2).deposit).toBe(0);
  expect(at("daniell", 3, false).volts).toBeUndefined();
  expect(at("daniell", 3, false).deposit).toBe(0);
  expect(at("daniell").deposit).toBeGreaterThan(0);
});
it("hydrogen reference changes sign on reversal", () => {
  expect(at("reference").volts).toBe(0.34);
  expect(at("reference", 2, false).volts).toBe(-0.34);
});
it("identical lemon cells in opposing series cancel", () => {
  expect(at("lemon").volts).toBe(2 * at("lemon", 2).volts!);
  expect(at("lemon", 3, false).volts).toBe(0);
});
it("brine needs current, bleaching after power off", () => {
  expect(at("brine", 2).charge).toBe(at("brine").charge);
  expect(at("brine", 4, false).charge).toBe(0);
  expect(one("brine", 4, 0, false).paper).toBe(one("brine", 0).paper);
  expect(one("brine", 4).paper).not.toBe(one("brine", 0).paper);
});
it("aluminium sulfide is solid before the glow fades", () => {
  expect(one("aluminium", 2).glow).toBe(1);
  expect(one("aluminium").glow).toBe(0);
  expect(one("aluminium").particles!.amount).toBe(1);
});
it("rust grows with time in aerated water", () => {
  expect(at("rust", 2).hours).toBe(24);
  expect(at("rust").hours).toBe(72);
  expect(one("rust", 3, 0, false).particles!.amount).toBe(0);
  expect(one("rust", 2).particles!.amount).toBeLessThan(
    one("rust").particles!.amount,
  );
});
it("zinc must contact the nail", () => {
  expect(one("zinc", 3, 1).particles!.amount).toBeLessThan(
    one("zinc").particles!.amount,
  );
  expect(one("zinc", 3, 1, false).particles!.amount).toBe(
    one("zinc").particles!.amount,
  );
});

it("retains the binary inventory during progressive distillation", async () => {
  const { distillation } = await import("../src/engine/schoolPractical");
  let last = distillation(0);
  for (let take = 0.25; take <= 24; take += 0.25) {
    const next = distillation(take);
    expect(next.boiling).toBeGreaterThan(last.boiling);
    expect(next.remainingFraction).toBeLessThan(last.remainingFraction);
    expect(next.ethanol + next.remainingFraction * (100 - take)).toBeCloseTo(
      15,
      9,
    );
    expect(next.ethanol - last.ethanol).toBeLessThan(0.25);
    expect(next.ethanol).toBeGreaterThan(last.ethanol);
    last = next;
  }
});
it("keeps sucrose in crystals and mother liquor after cooling", () => {
  const s = at("sugar");
  expect(s.crystals_g).toBeCloseTo(18 - 7 * 2.039, 5);
  expect(s.crystals_g! + s.dissolved_g!).toBeCloseTo(18);
  expect(at("sugar", 4, false).dissolved_g).toBe(18);
});
it("two electrons per H2, no electrolysis on the blank", () => {
  expect(at("brine").hydrogen_mol).toBeCloseTo(10 / (2 * 96485.33212), 10);
  expect(at("brine", 4, false).hydrogen_mol).toBe(0);
});
