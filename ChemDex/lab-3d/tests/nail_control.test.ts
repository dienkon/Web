import { it, expect } from 'vitest';
import { holdNail } from '../src/components/NailControl';
import { useAppStore } from '../src/store/useAppStore';
import { StockWorld } from '../src/physical/StockWorld';
import { stockContainer } from '../src/physical/stockAdapter';
import { stockLiquidContactFraction } from '../src/physical/stockLiquidContact';

it.each(['CuSO4 (0.1 M)', 'H2SO4 (dil)'])(
  'immerses, lifts and drops one nail in %s',
  async (solution) => {
    const get = useAppStore.getState;
    const id = 'beaker_1';
    const sample = () => get().vessels[id];
    get().resetWorkbench();
    useAppStore.setState({ moveMode: false, isSimulationPaused: false });
    await get().mixSubstances(id, solution, 30, undefined, { localOnly: true });
    await holdNail(id, 0.5);
    expect(sample().nailTravel).toBe(0);
    const world = await StockWorld.create();
    const setDepth = (nailTravel?: number) => {
      const v = { ...sample(), nailTravel };
      world.sync({ containers: [stockContainer(v, false)!], contacts: [], spills: [] });
      const snap = world.advance(1 / 30, false);
      expect(snap.grains).toHaveLength(1);
      expect(snap.escapes).toHaveLength(0);
      const stockMotion = { tick: snap.tick, grains: snap.grains.map((g) => g.pose) };
      useAppStore.setState((s) => ({ vessels: { ...s.vessels, [id]: { ...v, stockMotion } } }));
      return stockLiquidContactFraction(sample(), 'Fe (nail)');
    };
    const progress = () => get().activeKinetics[id]?.progress;
    try {
      get().tickSimulation(0.1);
      expect(progress()).toBe(0);
      expect(setDepth(0)).toBe(0);
      get().tickSimulation(0.1);
      expect(progress()).toBe(0);
      const partial = setDepth(0.5);
      expect(partial).toBeGreaterThan(0);
      expect(setDepth(1)).toBeGreaterThan(partial);
      get().tickSimulation(0.2);
      const reacted = progress();
      expect(reacted).toBeGreaterThan(0);
      expect(setDepth(0)).toBe(0);
      get().tickSimulation(0.2);
      expect(progress()).toBe(reacted);
      const nail = sample().stockMotion!.grains[0];
      setDepth();
      const fallen = sample().stockMotion!.grains[0];
      expect(fallen.id).toBe(nail.id);
      expect(fallen.position_m[1]).toBeLessThan(nail.position_m[1]);
    } finally {
      world.free();
      get().resetWorkbench();
    }
  },
  20000,
);
