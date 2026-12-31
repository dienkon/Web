import {
  advanceGas,
  equilibriumAmount,
  gasOpacity,
  initialSamples,
  nitrogenKc,
  nitrogenTotal,
} from "../src/engine/gasEquilibrium";
import { connectCell, indicatorLamp } from "../src/engine/schoolCell";
import { separatedLayers } from "../src/science/liquidLayers";
import { beforeEach, expect, it } from "vitest";
import { useAppStore } from "../src/store/useAppStore";
import { bulkMoles } from "../src/science/benchObservation";

import { benchExperiments } from "../src/data/knttBench";
import { CHEMICAL_DATABASE } from "../src/data/chemicals";
import { autoExperimentsByPage } from "../src/data/knttAuto";
import { AUTO_EXPERIMENTS } from "../src/vfx/autoplay/AutoExperiment";
import { schoolPrograms } from "../src/vfx/autoplay/knttPrograms";
import { ReactionProgramSchema } from "../src/shared/programSchema";
import { auditEquation } from "../src/science/balance";

const get = useAppStore.getState;
const id = "beaker_1";
const sample = () => get().vessels[id];
const mol = (formula: string) => bulkMoles(sample(), formula);
function wait(seconds = 18) {
  for (let i = 0; i < 5 * seconds; i++) get().tickSimulation(0.2);
}
async function dose(formula: string, amount: number) {
  await get().mixSubstances(id, formula, amount, undefined, {
    localOnly: true,
  });
  expect(get().mixError).toBeFalsy();
  wait();
}
beforeEach(() => {
  get().resetWorkbench();
  get().setSimulationPaused(false);
  get().focusVessel(id, true);
  useAppStore.setState({ moveMode: false });
});
it.each(["CH3COCH3", "CH3CHO"])(
  "limits iodoform by iodine with %s",
  async (formula) => {
    await dose("I2 (aq)", 15);
    await dose(formula, 0.5);
    expect(mol("CHI3")).toBe(0);
    await dose("NaOH", 1);
    expect(mol("CHI3")).toBeCloseTo(0.000005, 8);
    expect(sample().precipitateSubstance).toBe("CHI3");
    expect(mol("NaI")).toBeCloseTo(0.000015, 8);
  },
);
it("compares Mg in cold and heated water on the plate", async () => {
  await dose("H2O", 10);
  await dose("Phenolphthalein", 0.1);
  await dose("Mg", 0.05);
  expect(mol("Mg(OH)2")).toBe(0);
  expect(get().setStudyHeat(id, 85)).toBe(true);
  wait(155);
  expect(mol("Mg(OH)2")).toBeGreaterThan(0.0001);
  expect(sample().ph).toBeGreaterThan(9);
});

it.each(benchExperiments)(
  "$grade p$page $title",
  async (row) => {
    if (row.practical) {
      const { practicals } = await import("../src/data/schoolPracticals");
      expect(practicals[row.practical].title).toBe(row.title);
      return;
    }
    if (row.gasMode) {
      const mode = row.gasMode;
      const [a, b, c] = initialSamples(mode);
      const settle = (s: typeof a) => {
        for (let i = 0; i < 300; i++) s = advanceGas(mode, s, 0.2);
        expect(s.colored).toBeCloseTo(equilibriumAmount(mode, s), 6);
        if (mode !== "iodine") {
          const n2o4 = (nitrogenTotal - s.colored) / 2;
          expect((n2o4 * s.volume) / s.colored ** 2).toBeCloseTo(
            nitrogenKc(s.temperature),
            5,
          );
        }
        return s;
      };
      if (mode === "iodine") {
        expect(gasOpacity(mode, a)).toBeGreaterThan(gasOpacity(mode, b));
        const out = settle(a);
        expect(out).toEqual(settle(b));
        expect(((2 * (1 - out.colored)) / out.colored) ** 2).toBeCloseTo(50);
      } else if (mode === "thermal") {
        const cold = settle({ ...a, target: 5 }),
          hot = settle({ ...c, target: 65 });
        expect(gasOpacity(mode, cold)).toBeLessThan(gasOpacity(mode, b));
        expect(gasOpacity(mode, hot)).toBeGreaterThan(gasOpacity(mode, b));
        expect(settle({ ...hot, target: 25 })).toEqual(b);
      } else {
        const compressed = { ...a, volume: 25 };
        const final = settle(compressed);
        expect(gasOpacity(mode, compressed)).toBeGreaterThan(
          gasOpacity(mode, final),
        );
        expect(gasOpacity(mode, final)).toBeGreaterThan(gasOpacity(mode, a));
        expect(settle({ ...final, volume: 50 })).toEqual(a);
      }
      return;
    }
    const status = [];
    for (const [f, n] of row.portions) {
      expect(
        CHEMICAL_DATABASE.some((c) => c.formula === f),
        f,
      ).toBe(true);
      await dose(f, n);
      status.push(sample().precipitateSubstance || sample().liquidColor);
    }
    if (row.activation === "s_oxygen") {
      get().sealVessel(id);
      expect(
        get().operateBench(id, { kind: "gas", formula: "O2", volume_ml: 30 }),
      ).toBeNull();
    }
    if (row.activation) {
      expect(
        get().operateBench(id, {
          kind: "activate",
          id: row.activation,
          temperature_c: row.activation === "kmno4_thermal" ? 220 : undefined,
        }),
      ).toBeNull();
    }
    if (row.heat) {
      expect(get().setStudyHeat(id, row.heat)).toBe(true);
      wait(165);
    } else wait(20);
    const s = sample();
    expect(s.isShattered).toBe(false);
    expect(
      s.contents.every((c) => c.moles >= 0 && Number.isFinite(c.moles)),
    ).toBe(true);
    if (row.conductivity) {
      expect(indicatorLamp(s)).toBe(row.title.includes("nước muối"));
      if (row.title.includes("muối khan")) {
        await dose("H2O", 20);
        expect(indicatorLamp(sample())).toBe(true);
      }
    } else if (row.electrolyte) {
      const connected = connectCell(s, row.electrolyte);
      expect(connected).toBeTruthy();
      useAppStore.setState((state) => ({
        vessels: { ...state.vessels, [id]: connected! },
      }));
      wait(10);
      const after = sample(),
        cell = after.schoolCell!;
      expect(after.liquidColor).not.toBe("#f8fafc");
      expect(cell.charge_C).toBeCloseTo(5, 5);
      expect(cell.copper_g).toBeCloseTo((5 * 63.546) / (2 * 96485.33212), 8);
      expect(cell.gas_mol).toBeCloseTo(
        5 / ((row.electrolyte === "CuSO4" ? 4 : 2) * 96485.33212),
        9,
      );
      const gas = row.electrolyte === "CuSO4" ? "O2" : "Cl2";
      expect(
        after.mass_g + cell.copper_g + after.escapedGas_g![gas],
      ).toBeCloseTo(s.mass_g, 5);
      useAppStore.setState((state) => ({
        vessels: {
          ...state.vessels,
          [id]: { ...after, schoolCell: { ...cell, current_A: 0 } },
        },
      }));
      wait(2);
      expect(sample().schoolCell?.charge_C).toBe(cell.charge_C);
    } else if (row.page === 107) {
      expect(s.escapedGas_g?.I2).toBeCloseTo(0.1, 4);
      expect(mol("I2 (solid)")).toBeLessThan(1e-8);
    } else if (row.page === 86) {
      expect(separatedLayers(s).lower).toBe("aqueous");
      expect(
        s.contents.some(
          (c) =>
            c.liquidLayer === "organic" && c.formula === "Br2" && c.moles > 0,
        ),
      ).toBe(true);
    } else if (row.title.startsWith("Hexane")) {
      expect(separatedLayers(s).lower).toBe("aqueous");
      expect(separatedLayers(s).upperVolume_ml).toBeCloseTo(5);
      expect(mol("KMnO4")).toBeGreaterThan(0);
      expect(mol("MnO2")).toBe(0);
    } else if (row.title.startsWith("H₂O₂ ·")) {
      expect(s.hasGas).toBe(false);
    } else if (row.title.startsWith("Mg trong nước nguội ·")) {
      expect(mol("Mg")).toBeGreaterThan(0);
      expect(mol("Mg(OH)2")).toBe(0);
      expect(s.hasGas).toBe(false);
    } else if (row.title.startsWith("Cu trong HCl")) {
      expect(mol("Cu")).toBeCloseTo(0.05 / 63.546, 5);
      expect(s.hasGas).toBe(false);
    } else if (row.title.startsWith("Nhận biết NaF")) {
      expect(s.hasPrecipitate).toBe(false);
      expect(mol("NaF")).toBeGreaterThan(0);
    } else if (row.title.startsWith("Phức bạc")) {
      expect(status[1]).toBe("AgCl");
      expect(mol("[Ag(NH3)2]Cl")).toBeGreaterThan(0);
    } else if (row.equation.includes("⇌"))
      expect(status[0]).not.toBe(s.liquidColor);
    else expect(s.lastReactionId).toBeTruthy();
    // A successful first reaction must not mask a missing second stage.
    if (row.title.startsWith("Tráng bạc")) expect(mol("Ag")).toBeGreaterThan(0);
    if (row.equation.includes("Cu₂O↓")) expect(mol("Cu2O")).toBeGreaterThan(0);
    if (row.page === 115 && !row.title.includes("NaF")) {
      const halide = row.portions[0][0].match(/^Na(Cl|Br|I)/)?.[1];
      expect(halide).toBeDefined();
      expect(s.precipitateSubstance).toBe("Ag" + halide);
    }
    if (row.equation.includes("SO₄²⁻ →")) {
      expect(s.precipitateSubstance).toBe(
        row.equation.includes("Ba²⁺") ? "BaSO4" : "CaSO4",
      );
    }
    if (row.title === "Carbonate và acid") {
      expect(status[1]).toBe("CaCO3");
      expect(mol("CaCO3")).toBeLessThan(1e-7);
    }
    if (row.title.startsWith("AlCl₃")) {
      expect(status[1]).toBe("Al(OH)3");
      expect(mol("Na[Al(OH)4]")).toBeGreaterThan(0);
    }
    if (
      row.title === "Methylamine và Cu²⁺" ||
      row.title === "Phức đồng với ammonia"
    ) {
      expect(status[1]).toBe("Cu(OH)2");
      expect(
        mol(row.page === 38 ? "[Cu(CH3NH2)4](OH)2" : "[Cu(NH3)4]SO4"),
      ).toBeGreaterThan(0);
    }
    if (row.title.startsWith("Chuẩn độ")) expect(status[2]).not.toBe(status[3]);
    if (row.title.startsWith("Thuỷ phân acetate"))
      expect(status[1]).not.toBe(s.liquidColor);
    if (row.activation === "fe_s_combination")
      expect(mol("FeS")).toBeGreaterThan(0);
    if (row.activation === "kmno4_thermal")
      expect(mol("K2MnO4")).toBeGreaterThan(0);
    if (row.activation === "s_oxygen")
      expect(s.lastReactionId).toBe("s_oxygen");
    if (row.title.startsWith("Iodoform")) {
      expect(s.precipitateSubstance).toBe("CHI3");
      expect(mol("CHI3")).toBeCloseTo(0.0001, 7);
    }
    if (row.title.startsWith("Glycerol")) {
      expect(mol("(C3H7O3)2Cu")).toBeGreaterThan(1e-4);
      expect(mol("Cu(OH)2")).toBeLessThan(1e-6);
    }
    if (row.title.startsWith("Ethanol"))
      expect(mol("Cu(OH)2")).toBeGreaterThan(1e-4);
  },
  20000,
);

it("opens real reaction programs and balances the new automatic reactions", () => {
  for (const { id } of autoExperimentsByPage)
    expect(
      AUTO_EXPERIMENTS.some((p) => p.id === id),
      id,
    ).toBe(true);
  for (const p of schoolPrograms) {
    ReactionProgramSchema.parse(p);
    const side = (role: string) =>
      p.chemistry.species
        .filter((s) => s.role === role)
        .map((s) => ({ formula: s.formula, coefficient: s.coeff }));
    expect(auditEquation(side("reactant"), side("product")).valid, p.id).toBe(
      true,
    );
  }
});
