import type { BurettePresentation } from './burettePresentation';
import type { PipettePresentation } from './pipettePresentation';
import { dropFlightPosition, verticalDropFlight } from './dropFlight';

export type Delivery = BurettePresentation | PipettePresentation;

export function streamPath(receipt: Pick<PipettePresentation, 'outlet' | 'surface'>) {
  return verticalDropFlight(receipt.outlet, receipt.surface[1]);
}

export function jetSegment(receipt: PipettePresentation) {
  if (receipt.direction !== 'dispense' || receipt.drops.length) return null;
  const flight = streamPath(receipt);
  const t = receipt.elapsed_s - receipt.position_s;
  if (t <= 0 || t >= receipt.transfer_s + flight.flightTime) return null;
  return { start: dropFlightPosition(flight, t - receipt.transfer_s), end: dropFlightPosition(flight, t) };
}

// Cumulative volumes at the simulation clock, independent of render cadence.
// Contact includes any material that missed or overflowed the intended vessel.
export function deliveryVolumes(r: Delivery, elapsed_s = r.elapsed_s) {
  if (!Number.isFinite(elapsed_s)) throw Error('Invalid instrument time');
  const total = r.volume_ml;
  let released = 0, contacted = 0;
  if ('flight' in r) {
    if (elapsed_s >= 0) released = total;
    if (elapsed_s >= r.flight.flightTime) contacted = total;
  } else if (r.direction !== 'dispense') {
    throw Error('Aspiration does not issue a delivery');
  } else if (r.drops.length) {
    for (const drop of r.drops) {
      const release = r.position_s + drop.release_s;
      if (elapsed_s >= release) released += drop.volume_ml;
      if (elapsed_s >= release + drop.flight.flightTime) contacted += drop.volume_ml;
    }
  } else {
    const flow = (start: number) => elapsed_s >= start + r.transfer_s ? total
      : total * Math.max(0, elapsed_s - start) / r.transfer_s;
    released = flow(r.position_s);
    contacted = flow(r.position_s + streamPath(r).flightTime);
  }
  released = Math.min(total, released);
  contacted = Math.min(released, contacted);
  return { reserved_ml: total - released, airborne_ml: released - contacted, contacted_ml: contacted };
}
