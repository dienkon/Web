import { describe, expect, it } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import { makeBurettePresentation } from '../src/handling/burettePresentation';
import { advancePipettePresentations, makePipettePresentation } from '../src/handling/pipettePresentation';
import { validInstrumentFlights, deliveryVolumes, jetSegment, streamPath } from '../src/handling/instrumentTransit';

const target = { id: 'target', name: 'Target', type: 'beaker', capacity_ml: 100,
  position: [1.25, -.135, -.8], rotationY: 0, isLocked: false, volume_ml: 10,
  contents: [{ formula: 'H2O', phase: 'l', mass_g: 10, moles: 10 / 18.015 }] } as VesselState;
const pipette = (volume_ml: number) => makePipettePresentation({ target, epoch: 4, direction: 'dispense', volume_ml,
  before: { volume_ml, color: '#fff' }, after: { volume_ml: 0, color: null } }, 1)!;

describe('instrument flight and contact', () => {
  it('keeps the last 0.02 mL in flight until contact', () => {
    const r = makeBurettePresentation({ target, epoch: 4, volume_ml: .02, standPosition: [1.25, 1.4, -.8], color: '#fff' }, 1)!;
    expect(deliveryVolumes(r, -1).reserved_ml).toBe(.02);
    expect(deliveryVolumes(r, r.flight.flightTime / 2)).toEqual({ reserved_ml: 0, airborne_ml: .02, contacted_ml: 0 });
    expect(deliveryVolumes(r, r.flight.flightTime).contacted_ml * .2 / 1000).toBeCloseTo(.000004, 14);
  });

  it.each([[.02, 1], [.05, 1], [.12, 3], [.2, 4], [.21, 0], [1, 0], [10, 0]])(
    'accounts for %s mL over %s drops or a finite stream', (volume, count) => {
      const r = pipette(volume);
      expect(r.drops).toHaveLength(count);
      const flight = streamPath(r).flightTime;
      const middle = deliveryVolumes(r, r.position_s + flight / 2);
      expect(middle.airborne_ml).toBeGreaterThan(0);
      expect(middle.contacted_ml).toBe(0);
      for (const fps of [30, 60, 120]) {
        let queue = [r], contacts = 0, amount = 0, previous = 0;
        for (let i = 0; i < Math.ceil(r.duration_s * fps) + 1; i++) {
          const time = i / fps;
          const { reserved_ml, airborne_ml, contacted_ml } = deliveryVolumes(r, time);
          expect(reserved_ml + airborne_ml + contacted_ml).toBeCloseTo(volume, 12);
          expect(contacted_ml).toBeGreaterThanOrEqual(previous);
          previous = contacted_ml;
          queue = advancePipettePresentations(queue, 1 / fps, r.epoch, undefined, (_, n) => {
            contacts++; amount += n;
          });
        }
        expect(queue).toHaveLength(0);
        expect(contacts).toBe(count || 1);
        expect(amount).toBeCloseTo(volume, 12);
        expect(previous).toBeCloseTo(volume, 12);
      }
    });

  it('rejects incomplete, out-of-order and corrupt saved droplet paths', () => {
    const valid = (receipt: ReturnType<typeof pipette>) => validInstrumentFlights({
      pipetteFlights: [{ receipt, historyKey: 'test', revision: 0,
        sample: { volume_ml: .12, mass_g: .12, temperature_c: 25, color: '#fff', substances: [], contents: [] } }],
    } as Parameters<typeof validInstrumentFlights>[0]);
    const r = pipette(.12);
    expect(valid(r)).toBe(true);
    expect(valid({ ...r, drops: r.drops.slice(1) })).toBe(false);
    expect(valid({ ...r, drops: [...r.drops].reverse() })).toBe(false);
    r.drops[0].flight.gravity = -1;
    expect(valid(r)).toBe(false);
  });

  it('moves both ends of a short stream and emits no ripple at release', () => {
    const r = pipette(.21), flight = streamPath(r).flightTime;
    const t = r.position_s + Math.min(r.transfer_s, flight) / 2;
    const front = jetSegment({ ...r, elapsed_s: t })!;
    expect(front.start).toEqual(r.outlet);
    expect(front.end[1]).toBeGreaterThan(r.surface[1]);
    expect(front.end[1]).toBeLessThan(r.outlet[1]);
    const tail = jetSegment({ ...r, elapsed_s: r.position_s + r.transfer_s + flight / 2 })!;
    expect(tail.start[1]).toBeLessThan(r.outlet[1]);
    let hits = 0;
    const queue = advancePipettePresentations([r], t, 4, undefined, () => hits++);
    expect(hits).toBe(0);
    advancePipettePresentations(queue, 10, 4, undefined, () => hits++);
    expect(hits).toBe(1);
  });
});
