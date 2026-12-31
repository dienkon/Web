import { expect, it } from 'vitest';
import { studies } from '../src/vfx/autoplay/textbook';
import {
  observationPlan,
  observationPlans,
  observationFrame,
  titrationFrame,
  smoothChange,
} from '../src/vfx/autoplay/observationPlans';
import { charSurface, fitCharToGlass } from '../src/vfx/autoplay/charSurface';
import { carbonColumn } from '../src/science/carbonColumn';
import { vesselInterior, vesselInnerRadius } from '../src/science/vesselDimensions';

it('maps every KNTT observation to exactly one playback plan', () => {
  expect(studies.map((s) => s.title)).toEqual(observationPlans.map((p) => p.title));
  expect(new Set(studies.map((s) => s.title)).size).toBe(108);
});
it.each(studies)('scrubs every transition in $title', (d) => {
  const plan = observationPlan(d);
  expect(plan.focus).not.toBe(d.note);
  expect(plan.seconds).toBeGreaterThan(1);
  expect(d.stages.length).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < d.stages.length; i++) {
    const stage = d.stages[i];
    expect(stage.samples).toHaveLength(d.columns.length);
    const frame = observationFrame(d, i);
    expect(frame.index).toBe(i);
    expect(i ? frame.to : frame.from).toBe(stage);
    if (i === 0) continue;
    const middle = observationFrame(d, i - 0.5);
    expect(middle.from).toBe(d.stages[i - 1]);
    expect(middle.to).toBe(stage);
    expect(smoothChange(middle.progress)).toBeCloseTo(0.5);
  }
});
it.each(['beaker', 'flask', 'test_tube'])('expands char into %s without crossing the glass', (type) => {
  const { maximumRadius, height } = vesselInterior(type);
  const limit = (h: number) => vesselInnerRadius(type, Math.min(height - 0.001, h + 0.001));
  const mesh = charSurface();
  try {
    let last = 0;
    for (const mass of [0.01, 0.4, 1, 3, 5, 7]) {
      const foam = carbonColumn(mass, 100, maximumRadius, height);
      expect(foam.height).toBeGreaterThan(last);
      last = foam.height;
      fitCharToGlass(mesh, foam.radius, foam.height, limit);
      const xyz = mesh.attributes.position;
      let broad = 0,
        excess = 0;
      for (let i = 0; i < xyz.count; i++) {
        const y = xyz.getY(i) * foam.height;
        const r = Math.hypot(xyz.getX(i), xyz.getZ(i)) * foam.radius;
        if (y < height) excess = Math.max(excess, r - limit(y));
        if (y > 0.14 * height && y < 0.85 * height) broad = Math.max(broad, r / maximumRadius);
      }
      expect(excess).toBeLessThan(0.005);
      if (type === 'beaker' && mass >= 3) expect(broad).toBeGreaterThan(0.94);
    }
  } finally {
    mesh.dispose();
  }
});

it('shows a cloud before the white sulfate bed and keeps the aluminium gel distinct', () => {
  const sulfate = studies.find((d) => d.title === 'Nhận biết sulfate')!;
  expect(sulfate.stages.map((stage) => stage.samples[0].suspension)).toEqual([undefined, 'cloud', 'fine']);
  const aluminium = studies.find((d) => d.title === 'AlCl₃ với NaOH')!;
  expect(aluminium.stages[1].samples[0].suspension).toBe('gel');
  expect(aluminium.stages[2].samples[0].solid).toBeUndefined();
});

it('removes consumed floating metals and distinguishes protected nails', () => {
  const water = studies.filter((d) => d.stages.some((stage) => stage.samples.some((v) => v.floating)));
  expect(water).toHaveLength(2);
  for (const d of water) {
    expect(d.stages.at(-1)!.samples.some((v) => v.floating || v.flame || v.bubbles)).toBe(false);
    expect(d.stages.at(-1)!.samples[0].metal).toBeUndefined();
  }
  const protection = studies.find((d) => d.title === 'Bảo vệ sắt bằng kẽm')!;
  expect(protection.stages.at(-1)!.samples.map((v) => [v.deposit, v.zinc])).toEqual([
    ['brown', undefined],
    [undefined, true],
  ]);
});

it.each([
  ['base', 10, 10],
  ['iron', 5, 20],
] as const)('separates transient %s colour from the persistent endpoint', (kind, target, hold) => {
  expect(titrationFrame(kind, 1, target, 'clear', 0).swirl).toBe(1);
  expect(titrationFrame(kind, target, target, 'clear', 4).active).toBe(false);
  expect(titrationFrame(kind, target + 0.01, target, 'blush', hold - 1).remaining).toBe(1);
  expect(titrationFrame(kind, target + 0.01, target, 'blush', hold).remaining).toBe(0);
  expect(titrationFrame(kind, target + 0.5, target, 'pink', hold).remaining).toBeUndefined();
});
it('fades the first permanganate drops more slowly in the demonstration', () => {
  expect(titrationFrame('iron', 0.1, 5, 'mint', 1).swirl).toBeGreaterThan(
    titrationFrame('iron', 4.8, 5, 'straw', 1).swirl,
  );
});
