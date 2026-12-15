import { describe, expect, it } from 'vitest';
import {
  observations,
  solutionSignals,
  cues,
  liveBurnState,
  burnProfiles,
  burnState,
  liveBurns,
  metalPosition,
  type Burn,
} from '../src/vfx/observations/observations';
import {
  closureDimensions,
  createPlug,
  bottleShell,
  capMesh,
  bottleLabel,
} from '../src/components/three/labGlassGeometry';
import { solidAerosolVisuals } from '../src/vfx/solidAerosolVisuals';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import type { VesselState } from '../src/types/chemistry';

describe('H–P observations', () => {
  it('tracks the 27 source links and covers each requested element', () => {
    expect(new Set(observations.flatMap((o) => [...o.clips])).size).toBe(27);
    expect(new Set(observations.map((o) => o.id)).size).toBe(observations.length);
    expect([...new Set(observations.map((o) => o.element))].sort()).toEqual(
      'Ag Al B Be C Ca Cu F Fe H Li Mg N Na Ne O P Si'.split(' '),
    );
  });
  it.each(observations.flatMap((o) => ('program' in o ? [o.program] : [])))(
    'starts and finishes %s on the actual auto bench',
    (id) => {
      const experiment = new AutoExperiment(id, false);
      for (let i = 0; i < 2600 && !['error', 'complete'].includes(experiment.phase); i++) experiment.tick(0.1);
      expect(experiment.error).toBeNull();
      expect(experiment.phase).toBe('complete');
      expect(experiment.progress).toBeGreaterThan(0.5);
    },
    60000,
  );
  it('matches the observed sequence when seeking in either direction', () => {
    expect(solutionSignals(0.95).blue).toBeGreaterThan(0.9);
    expect(solutionSignals(0.88).blue).toBeLessThan(0.02);
    expect(solutionSignals(0.64).blue).toBe(1);
    expect(solutionSignals(0.91).hot).toBe(0);
    expect(solutionSignals(0.91).pink).toBe(1);
    expect(solutionSignals(0.5).foam).toBeGreaterThan(solutionSignals(0.93).foam);
    expect(solutionSignals(0.72).neon).toBeGreaterThan(solutionSignals(0.39).neon);
    expect(solutionSignals(0.7).diluted).toBe(0);
    expect(liveBurnState('flash', 0.4).light).toBe(0);
    expect(liveBurnState('magnesium', 0.3).light).toBeGreaterThan(0.5);
    expect(solutionSignals(1).neon).toBe(0);
    for (const { id } of observations) {
      const list = cues[id];
      expect(list.length).toBeGreaterThanOrEqual(3);
      expect(list.every(([x], i) => x >= 0 && x <= 1 && (!i || x > list[i - 1][0]))).toBe(true);
    }
  });
  it('keeps the wake inside the glass and exhausts both pellets', () => {
    for (const na of [true, false]) {
      for (let i = 0; i <= 1000; i++) {
        const { x, z, radius } = metalPosition(na, i / 1000);
        expect(Math.hypot(x, z) + radius).toBeLessThan(0.96);
      }
      expect(metalPosition(na, 1).radius).toBe(0);
    }
  });
  it('does not keep emitting light after consumption and preserves the smoke tail', () => {
    for (const id of Object.keys(burnProfiles) as Burn[]) {
      const [, start, end, density] = burnProfiles[id];
      expect(burnState(id, 0).light).toBe(0);
      expect(burnState(id, 1).light).toBe(0);
      expect(burnState(id, (start + end) / 2).light).toBeGreaterThan(0.15);
      expect(Math.max(...Array.from({ length: 101 }, (_, i) => burnState(id, i / 100).light))).toBeGreaterThan(0.65);
      if (density) expect(burnState(id, end).smoke).toBeGreaterThan(0);
      expect(burnState(id, 1).smoke).toBe(0);
    }
    expect(liveBurns.has('h2_o2_pop_test')).toBe(true);
    expect(burnState('flash', 0.4).light).toBe(0);
    expect(burnState('whiteP', 0.19).light).toBeLessThan(0.2);
  });
  it.each([
    ['red_p_o2_sun', 'P2O5'],
    ['white_p4_autoignite', 'P4O10'],
    ['li_o2_crimson_burn', 'Li2O'],
    ['mg_co2_dry_ice_burn', 'MgO'],
  ])('samples new %s oxide once', (id, formula) => {
    const sample = { contents: [{ formula, phase: 's', solidOrigin: 'precipitate', moles: 0.001 }] } as VesselState;
    const old = { contents: [] } as unknown as VesselState;
    expect(solidAerosolVisuals(sample, old, id, 0.1)[0].mol_s).toBeCloseTo(0.01);
    expect(solidAerosolVisuals(sample, sample, id, 0.1)).toEqual([]);
    expect(solidAerosolVisuals(sample, old, 'zn_hcl', 0.1)).toEqual([]);
  });
});

describe('Lab closures', () => {
  it.each(['beaker', 'flask', 'test_tube', 'cylinder'])('fits the bore and covers the lip of %s', (type) => {
    const { rim, bore, depth } = closureDimensions(type);
    const plug = createPlug(type);
    const p = plug.attributes.position;
    let reach = 0;
    for (let i = 0; i < p.count; i++) {
      const radius = Math.hypot(p.getX(i), p.getZ(i));
      if (p.getY(i) < 0) expect(radius).toBeLessThan(bore);
      reach = Math.max(reach, radius);
    }
    expect(reach).toBeGreaterThan(rim);
    expect(depth).toBeGreaterThan(0);
    plug.dispose();
  });
  it('leaves a clear outlet and seats the cap and curved label', () => {
    for (const geo of [bottleShell, capMesh, bottleLabel]) geo.computeBoundingBox();
    expect(bottleShell.boundingBox!.max.y).toBeCloseTo(0.92);
    expect(bottleLabel.parameters.radiusTop).toBeGreaterThan(bottleShell.boundingBox!.max.x);
    expect(capMesh.boundingBox!.max.x * 0.174).toBeGreaterThan(0.145);
  });
});
