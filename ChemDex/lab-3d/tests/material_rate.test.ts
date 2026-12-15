import { it, expect } from 'vitest';
import { getProgramById } from '../src/vfx/programs/library';
import { materialProgress } from '../src/engine/materialRate';
import { advanceReaction } from '../src/engine/advanceReaction';
import { planStudioProgram, createStudioSample } from '../src/engine/studioProgram';
import type { VesselState } from '../src/types/chemistry';

const programs = [
  'fe_cuso4',
  'caco3_hcl',
  'nh3_hcl',
  'kmno4_oxalic',
  'k2cr2o7_feso4',
  'nahco3_heat',
  'al_hcl',
  'fecl3_naoh',
];
it.each(programs)('%s reaches its declared half conversion after induction, independent of subdivision', (id) => {
  const program = getProgramById(id)!;
  const { halfTime_s, induction_s = 0 } = program.chemistry.kinetics;
  const seconds = halfTime_s + induction_s;
  for (const count of [1, 3, 30, 240]) {
    const sample = { program, progress: 0, inductionElapsed_s: 0 };
    for (let i = 0; i < count; i++) sample.progress = materialProgress(sample, seconds / count);
    expect(sample.progress).toBeCloseTo(0.5, 9);
  }
});

it('distinguishes surface recession, growing resistance and second-order tails', () => {
  const run = (id: string, halfLives: number) => {
    const program = getProgramById(id)!;
    return materialProgress({ program, progress: 0 }, program.chemistry.kinetics.halfTime_s * halfLives);
  };
  expect(run('caco3_hcl', 2)).toBeCloseTo(1 - (2 * Math.cbrt(0.5) - 1) ** 3, 9);
  expect(run('fe_cuso4', 2)).toBeCloseTo((Math.sqrt(7) - 1) / 2, 9);
  expect(run('k2cr2o7_feso4', 2)).toBeCloseTo(2 / 3, 9);
  expect(run('k2cr2o7_feso4', 100)).toBeCloseTo(100 / 101, 9);
});

it('uses only the part of the time step past induction and stops during a pause', () => {
  const program = getProgramById('kmno4_oxalic')!;
  const state = { program, progress: 0, inductionElapsed_s: 0 };
  const delay = program.chemistry.kinetics.induction_s!;
  expect(materialProgress(state, delay - 0.01)).toBe(0);
  for (const dt of [0, NaN, Infinity, -1]) expect(materialProgress(state, dt)).toBe(0);
  expect(state.inductionElapsed_s).toBeCloseTo(delay - 0.01);
  expect(materialProgress(state, 0.02)).toBeGreaterThan(0);
});

const shell = {
  id: 'beaker',
  name: 'Test',
  type: 'beaker',
  position: [0, 0, 0],
  rotationY: 0,
  isLocked: false,
  temperature_c: 25,
  ph: 7,
  capacity_ml: 100,
  volume_ml: 0,
  volume: 0,
  contents: [],
  substances: [],
  mass_g: 0,
  hasGas: false,
  hasPrecipitate: false,
  isBoiling: false,
} as VesselState;

it.each(['fe_cuso4', 'caco3_hcl', 'nh3_hcl', 'k2cr2o7_feso4', 'na_h2o'])(
  '%s ignores the presentation duration throughout the material step',
  (id) => {
    const program = getProgramById(id)!;
    const sample = createStudioSample(program, shell);
    const plan = planStudioProgram(program, sample, 'vi');
    expect(plan.kinetics).toBeTruthy();
    const run = (scale: number, stirred = false) => {
      const state = structuredClone(plan.kinetics!);
      state.duration *= scale;
      state.program!.visual.duration_s *= scale;
      const v = structuredClone(sample);
      const values = [];
      for (let i = 0; i < 12; i++) {
        state.progress = advanceReaction(state, v, 0.025, stirred);
        values.push(state.progress);
      }
      return values;
    };
    const reference = run(1);
    expect(reference[0]).toBeGreaterThan(0);
    expect(run(10)).toEqual(reference);
    if (id === 'fe_cuso4') expect(run(1, true)[0]).toBeGreaterThan(reference[0]);
  },
);
