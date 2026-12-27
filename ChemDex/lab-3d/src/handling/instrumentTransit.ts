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
    // Assign the subtraction residue to the final drop. A 1.00 → 0.95 mL
    // transfer may be stored as 0.050000000000000044 mL.
    let allReleased = true, allContacted = true;
    for (const drop of r.drops) {
      const release = r.position_s + drop.release_s;
      if (elapsed_s >= release) released += drop.volume_ml;
      else allReleased = false;
      if (elapsed_s >= release + drop.flight.flightTime) contacted += drop.volume_ml;
      else allContacted = false;
    }
    if (allReleased && Math.abs(total - released) < 1e-12) released = total;
    if (allContacted && Math.abs(total - contacted) < 1e-12) contacted = total;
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

type Materials = import('../types/chemistry').LabMaterialSnapshot;

function validPoint(value: unknown) {
  return Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
}

function validPath(path: ReturnType<typeof verticalDropFlight>) {
  return validPoint(path.start) && validPoint(path.target) &&
    Number.isFinite(path.gravity) && path.gravity > 0 &&
    Number.isFinite(path.flightTime) && path.flightTime >= 0;
}

function validRotation(rotation: unknown) {
  return Array.isArray(rotation) && rotation.length === 4 && rotation.every(Number.isFinite);
}

/** Older checkpoints have neither queue. Never silently drop part of a new one. */
export function validInstrumentFlights(materials?: Materials) {
  if (!materials) return true;
  try {
    for (const key of ['buretteFlights', 'pipetteFlights'] as const) {
      const entries = materials[key];
      if (entries === undefined) continue;
      if (!Array.isArray(entries) || entries.length > (key === 'buretteFlights' ? 128 : 32)) return false;
      for (const item of entries) {
        const { receipt: r, sample } = item;
        if (!Number.isSafeInteger(item.revision) || typeof item.historyKey !== 'string' ||
          !r.targetId || !Number.isSafeInteger(r.id) || !validPoint(r.outlet) || !validPoint(r.surface) ||
          !validPoint(r.targetPose.position) || !validRotation(r.targetPose.rotation) ||
          !Number.isFinite(r.elapsed_s) || !Number.isFinite(r.duration_s) || !(r.duration_s > r.elapsed_s) ||
          !Number.isFinite(r.volume_ml) || !(r.volume_ml > 0) || !Number.isFinite(sample.temperature_c) ||
          !Number.isFinite(sample.volume_ml) || sample.volume_ml <= 0 || !Number.isFinite(sample.mass_g) || sample.mass_g < 0 ||
          !Array.isArray(sample.substances) || !Array.isArray(sample.contents) ||
          !sample.contents.every(row => typeof row.formula === 'string' && Number.isFinite(row.moles) &&
            row.moles >= 0 && Number.isFinite(row.mass_g) && row.mass_g >= 0)) return false;
        if (key === 'buretteFlights') {
          if (!('source' in item) || !item.source.reagentFormula || !Number.isFinite(item.source.concentration_M) ||
            item.source.concentration_M < 0 || !('flight' in r) || !validPath(r.flight) || !validPoint(r.standPosition) ||
            r.elapsed_s < 0 || r.elapsed_s >= r.flight.flightTime || r.volume_ml > .05) return false;
        } else {
          if (!('drops' in r) || r.direction !== 'dispense' || !Array.isArray(r.drops) ||
            !(r.position_s >= 0) || !Number.isFinite(r.position_s) || !Number.isFinite(r.transfer_s) || !(r.transfer_s > 0) ||
            !r.before || !r.after || !validPoint(r.toolPosition) || !validRotation(r.toolRotation) || r.volume_ml > 10 ||
            r.drops.length > 4) return false;
          let total = 0, previous = -1;
          for (const drop of r.drops) {
            if (!validPath(drop.flight) || !Number.isFinite(drop.release_s) || drop.release_s < 0 ||
                !Number.isFinite(drop.volume_ml) || !(drop.volume_ml > 0)) return false;
            const arrival = r.position_s + drop.release_s + drop.flight.flightTime;
            if (!(arrival > previous) || arrival > r.duration_s) return false;
            previous = arrival;
            total += drop.volume_ml;
          }
          if (r.drops.length && Math.abs(total - r.volume_ml) > 1e-12) return false;
          if (!r.drops.length && r.position_s + r.transfer_s + streamPath(r).flightTime > r.duration_s) return false;
        }
        const expected = r.volume_ml - deliveryVolumes(r).contacted_ml;
        if (!(expected > 0) || Math.abs(expected - sample.volume_ml) > 1e-9) return false;
      }
    }
    return true;
  } catch { return false; }
}
