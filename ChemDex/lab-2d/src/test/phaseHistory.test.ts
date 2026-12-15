import { leadIodideLayers } from '../engine/leadIodideLayers';
import { describe, it, expect } from 'vitest';
import { runSimulationCycle } from '../chemistry/reactions/engine';
import { stepTemperatureSolubility } from '../engine/simulationTick';
import type { SubstanceQuantity } from '../types/chemistry';

describe('shared 2D and 3D lead iodide comparison', () => {
  for (const fps of [30, 60, 120]) it('preserves the inventory and growth history at ' + fps + ' Hz', () => {
    let contents: SubstanceQuantity[] = [
      { formula: 'PbI2', state: 's', mass_g: .2, moles: .2 / 461.01 },
      { formula: 'H2O', state: 'l', mass_g: 100, moles: 100 / 18.015 },
    ];
    function evolve(temp: number, seconds: number) {
      for (let i = 0; i < fps * seconds; i++) {
        contents = stepTemperatureSolubility(contents, 100, temp, 1/fps).contents;
        if (i % fps === 0) expect(contents.reduce((sum,c) => sum+c.mass_g,0)).toBeCloseTo(100.2,10);
      }
    }
    const solid = () => contents.find(c => c.formula === 'PbI2' && c.state === 's');
    const morphology = () => runSimulationCycle(contents,100,20).precipitateLayers?.find(l => l.formula === 'PbI2')?.morphology;
    evolve(20, 2);
    expect(morphology()).toBe('powder');
    expect(solid()?.recrystallized).toBeFalsy();
    const powder = leadIodideLayers({ contents });
    expect(powder.precipitateMorphology).toBe('powder');
    evolve(95, 60);
    const hot = leadIodideLayers({ ...powder, contents });
    expect(hot.hasPrecipitate).toBe(false);
    expect(hot.precipitateLayers).toEqual([]);
    expect(solid()?.mass_g ?? 0).toBeLessThan(1e-8);
    contents = JSON.parse(JSON.stringify(contents));
    evolve(20, 2);
    expect(solid()?.mass_g).toBeCloseTo(.05799337300323, 10);
    expect(solid()?.recrystallized).toBe(true);
    expect(morphology()).toBe('plates');
    const cooled = leadIodideLayers({ ...hot, contents });
    expect(cooled.precipitateMorphology).toBe('plates');
    expect(cooled.precipitateMass_g).toBe(solid()?.mass_g);
    expect(contents.reduce((sum,c) => sum+c.mass_g,0)).toBeCloseTo(100.2,10);
  });
});

it('does not infer cooling from a cold supersaturated input or an added solid', () => {
  const input: SubstanceQuantity[] = [
    { formula: 'PbI2', state: 'aq', mass_g: .2, moles: .2 / 461.01 },
    { formula: 'H2O', state: 'l', mass_g: 100, moles: 100 / 18.015 },
  ];
  const hot = stepTemperatureSolubility(input, 100, 95, 1);
  for (const contents of [input, [...hot.contents, { ...input[0], state: 's' as const }]]) {
    const cold = stepTemperatureSolubility(contents, 100, 20, 1);
    expect(cold.recrystallizedFormula).toBeUndefined();
    expect(leadIodideLayers(cold).precipitateMorphology).toBe('powder');
  }
});

it('only uses the liquid water inventory as solvent', () => {
  const salt: SubstanceQuantity = { formula: 'PbI2', state: 's', mass_g: .2, moles: .2 / 461.01 };
  const water: SubstanceQuantity = { formula: 'H2O', state: 'l', mass_g: 50, moles: 50 / 18.015 };
  expect(stepTemperatureSolubility([salt], 100, 95, 60).contents).toEqual([salt]);
  const cold = stepTemperatureSolubility([salt, water], 100, 20, 60);
  expect(cold.contents.find(c => c.state === 'aq')?.mass_g).toBeCloseTo(.0424, 10);
});
