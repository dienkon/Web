import { it, expect, describe } from 'vitest';
import {
  advanceProbe,
  cloudiness,
  gases,
  freshProbe,
  oxygenFraction,
  probeBlock,
  stepObservation,
  traceMouth,
  type Tool,
} from '../src/engine/gasProbe';
import type { VesselState } from '../src/types/chemistry';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { studySignals } from '../src/vfx/observations/observations';
import { useAppStore } from '../src/store/useAppStore';
const probe = (tool: Tool) => ({ ...freshProbe(tool), target: 0.85 });
const shell = (patch: Partial<VesselState> = {}) =>
  ({
    id: 'open',
    type: 'beaker',
    volume_ml: 80,
    capacity_ml: 250,
    temperature_c: 25,
    mass_g: 80,
    contents: [],
    ...patch,
  }) as VesselState;
describe('Gas samples', () => {
  it('requires insertion and time in the gas before relighting a glowing splint', () => {
    const p = probe('ember');
    expect(advanceProbe({ ...p, target: 0.24 }, gases.oxygen, 4).flame).toBe(0);
    expect(advanceProbe(p, gases.oxygen, 0.36).flame).toBe(0);
    const lit = advanceProbe(p, gases.oxygen, 1.2);
    expect(lit.result).toBe('relit');
    expect(lit.flame).toBeGreaterThan(1);
    expect(advanceProbe({ ...lit, target: 0 }, gases.air, 1).flame).toBeCloseTo(1);
    expect(advanceProbe(p, gases.air, 2).flame).toBe(0);
    expect(advanceProbe(probe('match'), gases.oxygen, 2).result).toBe('bright');
  });
  it('keeps a spent or extinguished stick out on retraction and on repeated testing', () => {
    const initial = probe('match');
    for (const mix of [gases.carbon, gases.nitrogen]) {
      const out = advanceProbe(initial, mix, 1.5);
      expect(out.result).toBe('out');
      expect(advanceProbe({ ...out, target: 0 }, gases.oxygen, 2).flame).toBe(0);
    }
    expect(advanceProbe(initial, gases.air, 28).result).toBe('spent');
    expect(advanceProbe(initial, gases.air, 0)).toBe(initial);
  });
  it('distinguishes CO2 from N2 with an independent indicator, dissolves with excess and stops out of gas', () => {
    const p = probe('lime');
    expect(advanceProbe(p, gases.nitrogen, 3).result).toBe('clear');
    const milk = advanceProbe(p, gases.carbon, 2.3);
    expect(milk.result).toBe('cloudy');
    expect(cloudiness(milk.dose)).toBe(1);
    const stop = advanceProbe({ ...milk, target: 0 }, gases.carbon, 1);
    expect(advanceProbe(stop, gases.carbon, 6).dose).toBe(stop.dose);
    expect(cloudiness(advanceProbe(milk, gases.carbon, 6).dose)).toBe(0);
  });
  it('uses current exhaust only, with finite mouth volume, ambient dilution and split-step invariance', () => {
    const old = shell({ escapedGas_g: { O2: 99 } });
    expect(traceMouth(old, undefined, 1)).toBeUndefined();
    const v = shell({ gasFlux: { dt_s: 0.1, escaped_mol_s: { O2: 0.015, CO2: 0.005 }, generated_mol_s: {} } });
    const a = traceMouth(v, undefined, 1)!;
    let split = traceMouth(v, undefined, 0.01);
    for (let i = 1; i < 100; i++) split = traceMouth(v, split, 0.01);
    expect(a.o2).toBeCloseTo(split!.o2, 8);
    expect(a.o2).toBeCloseTo(3 * a.co2, 7);
    expect(a.o2 + a.co2).toBeLessThan(1);
    expect(oxygenFraction(traceMouth(old, a, 12)!)).toBeLessThan(0.22);
    const b = stepObservation({ ...v, gasProbe: probe('ember') }, old, 1);
    expect(b.mass_g).toBe(v.mass_g);
    expect(b.contents).toBe(v.contents);
  });
  it('does not probe a closed, busy, damaged, hot, tilted or full vessel, unknown gas, or foam', () => {
    for (const patch of [
      { isSealed: true },
      { isShattered: true },
      { temperature_c: 95 },
      { rotationZ: 0.2 },
      { volume_ml: 249 },
      { foam_ml: 169 },
      { probeAir: { ...gases.air, unknown: 0.8 } },
    ]) {
      expect(probeBlock(shell(patch))).toBeTruthy();
    }
    expect(probeBlock(shell(), true)).toBeTruthy();
    expect(
      traceMouth(
        shell({ contents: [{ formula: 'O2', phase: 'g', mass_g: 0.32, moles: 0.01, location: 'foam' }] }),
        undefined,
        0.1,
        true,
      ),
    ).toBeUndefined();
  });
  it('keeps manual controls in sync with the bench clock and clears the probe when sealed', () => {
    const s = useAppStore.getState();
    s.resetWorkbench();
    try {
      s.setSimulationPaused(false);
      s.setVesselState('beaker_1', { gasProbe: probe('match') });
      for (let i = 0; i < 10; i++) useAppStore.getState().tickSimulation(0.1);
      expect(useAppStore.getState().vessels.beaker_1.gasProbe?.result).toBe('steady');
      s.setVesselState('beaker_1', { isSealed: true });
      expect(useAppStore.getState().vessels.beaker_1.gasProbe).toBeUndefined();
    } finally {
      s.resetWorkbench();
    }
  });
  it('uses a finite oxygen sample on the manual bench after opening, without double counting', () => {
    const s = useAppStore.getState();
    s.resetWorkbench();
    try {
      s.setSimulationPaused(false);
      const id = 'beaker_1';
      s.setVesselState(id, { isSealed: true });
      s.setVesselState(id, { contents: [{ formula: 'O2', phase: 'g', moles: 0.007, mass_g: 0.224 }], mass_g: 0.224 });
      s.setVesselState(id, { isSealed: false });
      s.setVesselState(id, { gasProbe: probe('ember') });
      for (let i = 0; i < 14; i++) useAppStore.getState().tickSimulation(0.1);
      const v = useAppStore.getState().vessels[id];
      expect(v.gasProbe?.result).toBe('relit');
      expect(v.escapedGas_g?.O2).toBeCloseTo(0.224, 6);
      expect(v.mass_g).toBeCloseTo(0, 6);
      expect(v.probeAir?.o2).toBeLessThan(0.5);
    } finally {
      s.resetWorkbench();
    }
  });
  it('does not force relighting for a dilute oxygen plume in the open auto beaker', () => {
    const e = new AutoExperiment('h2o2_mno2', false);
    let peak = 0,
      lit = false;
    for (let i = 0; i < 1100 && e.phase !== 'complete'; i++) {
      if (!e.sample.gasProbe && e.phase === 'react') e.sample = { ...e.sample, gasProbe: probe('ember') };
      e.tick(0.1);
      peak = Math.max(peak, e.sample.probeAir?.o2 ?? 0);
      if (e.sample.gasProbe?.result === 'relit') lit = true;
    }
    expect(e.error).toBeNull();
    expect(peak).toBeGreaterThan(0);
    expect(oxygenFraction({ ...gases.air, o2: peak })).toBeLessThan(0.32);
    expect(lit).toBe(false);
  }, 120000);
});
describe('frame order', () => {
  it('reproduces the key changes and they can be sought backwards', () => {
    expect(studySignals(0.36).milk).toBe(1);
    expect(studySignals(0.9).milk).toBe(0);
    expect(studySignals(0.264).iron).toBeGreaterThan(0.9);
    expect(studySignals(0.55).iron).toBe(0);
    expect(studySignals(0.55).haze).toBeGreaterThan(0.5);
    expect(studySignals(0.22).needles).toBeLessThan(studySignals(0.32).needles);
    expect(studySignals(0.9).blueCopper).toBe(1);
    expect(studySignals(0.94).black).toBeLessThan(0.2);
    expect(studySignals(0.99).mirror).toBe(1);
    expect(studySignals(0.38).soot).toBe(1);
    expect(studySignals(0.14).green).toBe(1);
    expect(studySignals(0.54).red).toBe(1);
    expect(studySignals(0.99).yellow).toBe(1);
  });
});
