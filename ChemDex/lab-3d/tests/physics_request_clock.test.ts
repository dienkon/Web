import { describe, expect, it } from 'vitest';
import { PhysicsRequestClock } from '../src/physical/PhysicsRequestClock';

describe('worker request backpressure', () => {
  it('bounds work after a slow response and eventually consumes every elapsed second', () => {
    const clock = new PhysicsRequestClock();
    clock.accumulate(3, false);
    let total = 0, requests = 0;
    while (clock.ready) {
      const seconds = clock.take();
      expect(seconds).toBeLessThanOrEqual(1 / 30);
      total += seconds; requests++;
    }
    expect(requests).toBe(90);
    expect(total).toBeCloseTo(3, 10);
  });
  it('drains slow frames without accumulating delay behind a busy worker', () => {
    for (const fps of [2, 4, 10, 30, 60, 120]) {
      const clock = new PhysicsRequestClock();
      let elapsed = 0;
      for (let i = 0; i < 3 * fps; i++) {
        clock.accumulate(1 / fps, false, 2);
        if (!clock.ready) continue;
        const batch = clock.takeBatch();
        elapsed += batch.seconds * batch.timeScale;
      }
      expect(elapsed).toBeCloseTo(6, 10);
    }
  });
  it('preserves each frame speed, bounding work to two simulated seconds', () => {
    const clock = new PhysicsRequestClock();
    clock.accumulate(0.25, false, 8);
    clock.accumulate(0.25, false, 2);
    const first = clock.takeBatch(), second = clock.takeBatch();
    expect(first.seconds * first.timeScale).toBeCloseTo(2);
    expect(second.seconds * second.timeScale).toBeCloseTo(0.5);
    expect(clock.ready).toBe(false);
  });
  it('clears delayed wall time during pause, including while a request is busy', () => {
    const clock = new PhysicsRequestClock();
    clock.accumulate(5, false);
    clock.accumulate(1, true);
    expect(clock.take()).toBe(0);
    clock.accumulate(1 / 120, false);
    expect(clock.take()).toBeCloseTo(1 / 120, 12);
  });
});
