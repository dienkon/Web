import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { vfxBus } from '../src/vfx/bus';

describe('H2SO4(conc) + H2O mixing-order physics & violent acid splatter', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkbench();
  });

  it('keeps stock H2SO4(conc) calm when poured into an empty dry beaker', async () => {
    const events: string[] = [];
    const off = vfxBus.on('acid:splatter', () => events.push('splatter'));
    try {
      await useAppStore.getState().mixSubstances('beaker_1', 'H2SO4 (conc)', 25);
      const beaker = useAppStore.getState().vessels.beaker_1;
      expect(events).toEqual([]);
      expect(Object.keys(useAppStore.getState().spills)).toHaveLength(0);
      expect(beaker.bumpingSurge).toBeFalsy();
      expect(beaker.temperature_c).toBeLessThan(35);
      expect(useAppStore.getState().globalWarning).toBeNull();
    } finally {
      off();
    }
  });

  it('warms smoothly WITHOUT splatter when concentrated H2SO4 is safely added to excess H2O', async () => {
    const events: string[] = [];
    const off = vfxBus.on('acid:splatter', () => events.push('splatter'));
    try {
      await useAppStore.getState().mixSubstances('beaker_1', 'H2O', 60);
      await useAppStore.getState().mixSubstances('beaker_1', 'H2SO4 (conc)', 15);
      const st = useAppStore.getState();
      const beaker = st.vessels.beaker_1;
      expect(events).toEqual([]);
      expect(Object.keys(st.spills)).toHaveLength(0);
      expect(beaker.bumpingSurge).toBeFalsy();
      expect(beaker.temperature_c).toBeGreaterThan(45);
      expect(beaker.temperature_c).toBeLessThan(100);
      expect(st.lastMixResult?.is_dangerous).toBe(false);
    } finally {
      off();
    }
  });

  it('violently flash-boils and splatters mass-conserving acid droplets when H2O is poured into concentrated H2SO4', async () => {
    const splatterEvents: Array<{ count?: number; isAcid?: boolean }> = [];
    const off = vfxBus.on('acid:splatter', e => splatterEvents.push({ count: e.count, isAcid: e.isAcid }));
    try {
      await useAppStore.getState().mixSubstances('beaker_1', 'H2SO4 (conc)', 25);
      const acidMassBefore = useAppStore.getState().vessels.beaker_1.mass_g;

      // Wrong order: pour H2O into concentrated H2SO4!
      await useAppStore.getState().mixSubstances('beaker_1', 'H2O', 10);

      const st = useAppStore.getState();
      const beaker = st.vessels.beaker_1;
      expect(splatterEvents.length).toBeGreaterThanOrEqual(1);
      expect(splatterEvents[0].isAcid).toBe(true);
      expect(splatterEvents[0].count).toBeGreaterThanOrEqual(30);

      // Violent boiling + bumping surge + critical safety warning
      expect(beaker.isBoiling).toBe(true);
      expect(beaker.bumpingSurge).toBe(true);
      expect(beaker.temperature_c).toBeGreaterThanOrEqual(100);
      expect(st.globalWarning).toBeTruthy();

      // Exact total mass conservation across beaker + splattered corrosive puddles on bench
      const spillMass = Object.values(st.spills).reduce((s, sp) => s + sp.mass_g, 0);
      expect(spillMass).toBeGreaterThan(0.5);
      expect(beaker.mass_g + spillMass).toBeCloseTo(acidMassBefore + 10.0, 2);

      // Surge stays visible during simulation ticks instead of being wiped immediately
      useAppStore.getState().tickSimulation(0.2);
      expect(useAppStore.getState().vessels.beaker_1.bumpingSurge).toBe(true);
    } finally {
      off();
    }
  });
});
