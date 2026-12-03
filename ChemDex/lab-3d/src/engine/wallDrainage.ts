import type { VesselState } from '../types/chemistry';
import type { WallDropDrainReceipt } from './wallDropletTransport';
import type { SpillDelivery } from './spillInventory';
import { vesselContours } from '../science/vesselContours';
import { wallSurfaceFrame } from '../science/wallDropletGeometry';
import { vesselLocalToWorld } from '../science/vesselScale';

/** Quasistatic vertical deposition below each actual exterior detachment
 * point. Snapshot the pose now; later vessel motion cannot drag a puddle.
 * Flight time/airborne heat exchange are not resolved by this boundary. */
export function wallDrainageDeliveries(vessel: VesselState, receipts: readonly WallDropDrainReceipt[]): SpillDelivery[] {
  if (!receipts.length) return [];
  const points = vesselContours(vessel.type).outer;
  return receipts.map(receipt => ({
    position: vesselLocalToWorld(vessel, wallSurfaceFrame(points, receipt.y, receipt.theta).position),
    sourceName: vessel.name,
    sample: { volume_ml: receipt.mass_g, mass_g: receipt.mass_g, temperature_c: receipt.temperature_c,
      substances: ['H2O'], color: '#f8fafc',
      contents: [{ formula: 'H2O', phase: 'l', mass_g: receipt.mass_g, moles: receipt.mass_g / 18.015 }] },
  }));
}
