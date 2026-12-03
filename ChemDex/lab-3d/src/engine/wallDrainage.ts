import type { VesselState } from '../types/chemistry';
import type { WallDropDrainReceipt } from './wallDropletTransport';
import type { SpillDelivery } from './spillInventory';
import { vesselContours } from '../science/vesselContours';
import { wallSurfaceFrame } from '../science/wallDropletGeometry';
import { vesselLocalToWorld, vesselBodyTransform } from '../science/vesselScale';
import { vesselLiquidUp } from '../science/vesselLiquidBoundary';
import { wallDropSurfaceMotion } from '../science/wallDropSurfaceAdvection';
import { liquidDropRadius, descendingFlightTime } from '../science/sceneUnits';
import { LAB_GEOMETRY } from '../core/labGeometry';
import { traceLaunchedStream } from '../pour/physics/ballistics';
import { getWorldVesselProfile } from '../pour/physics/profiles';
import { vesselWorldLiquidSurfaceY } from '../science/vesselGeometry';
import { pourTargetPose, scalePourSample, type PourParcel } from './pourTransport';
import { canReceivePour } from './decantTransfer';

export interface WallDrainageDelivery extends SpillDelivery {
  sourceId: string;
  velocity: [number, number, number];
  outward: [number, number, number];
}

/** Snapshot the exterior detachment point, tangent velocity and finite water.
 * Later vessel motion cannot drag already detached liquid. */
export function wallDrainageDeliveries(vessel: VesselState, receipts: readonly WallDropDrainReceipt[]): WallDrainageDelivery[] {
  if (!receipts.length) return [];
  const points = vesselContours(vessel.type).outer;
  const up = vesselLiquidUp(vessel)!, scale = vesselBodyTransform(vessel).metersPerLocalUnit;
  return receipts.map(receipt => {
    const frame = wallSurfaceFrame(points, receipt.y, receipt.theta);
    const position = vesselLocalToWorld(vessel, frame.position);
    const motion = wallDropSurfaceMotion(receipt.mass_g, receipt.temperature_c, frame, receipt.theta, up);
    const azimuth = [-Math.sin(receipt.theta), 0, Math.cos(receipt.theta)];
    const moving = vesselLocalToWorld(vessel, frame.position.map((p, i) => p
      + (frame.tangent[i] * motion.meridian_m_s + azimuth[i] * motion.azimuth_m_s) / scale) as [number, number, number]);
    const normal = vesselLocalToWorld(vessel, frame.position.map((p, i) => p + frame.normal[i]) as [number, number, number]);
    const length = Math.hypot(...normal.map((p, i) => p - position[i]));
    return { position, sourceId: vessel.id,
      velocity: moving.map((p, i) => p - position[i]) as [number, number, number],
      outward: normal.map((p, i) => (p - position[i]) / length) as [number, number, number], sourceName: vessel.name,
      sample: { volume_ml: receipt.mass_g, mass_g: receipt.mass_g, temperature_c: receipt.temperature_c,
        substances: ['H2O'], color: '#f8fafc',
        contents: [{ formula: 'H2O', phase: 'l', mass_g: receipt.mass_g, moles: receipt.mass_g / 18.015 }] },
    };
  });
}

let sequence = 0;
/** The falling drop inherits wall-tangent velocity. A spherical-volume center
 * is placed outside the glass at detachment; air drag/edge breakup are unsolved. */
export function createWallDrainageParcels(deliveries: readonly WallDrainageDelivery[], vessels: Record<string, VesselState>, cadence_s: number): PourParcel[] {
  return deliveries.map(delivery => {
    const radius = liquidDropRadius(delivery.sample.volume_ml);
    const exit = delivery.position.map((p, i) => p + radius * delivery.outward[i]) as [number, number, number];
    const time = descendingFlightTime(exit[1], delivery.velocity[1], LAB_GEOMETRY.tableTop_scene);
    const hitsTable = time !== null && Math.abs(exit[0] + delivery.velocity[0] * time) <= LAB_GEOMETRY.tableHalfWidth_scene
      && Math.abs(exit[2] + delivery.velocity[2] * time) <= LAB_GEOMETRY.tableHalfDepth_scene;
    const groundY = hitsTable ? LAB_GEOMETRY.tableTop_scene : LAB_GEOMETRY.floor_scene;
    const id = `wall_drop_${delivery.sourceId}_${Date.now()}_${++sequence}`;
    const parcel: PourParcel = { id, sessionId: id, sourceId: delivery.sourceId, sourceName: delivery.sourceName!,
      targetId: null, targetPose: '', stage: 'air', pointDrop: true, groundY,
      sample: scalePourSample(delivery.sample, 1), releasedVolume_ml: delivery.sample.volume_ml,
      // Retain the transport cadence for a subsequent wall-film/overflow proxy.
      duration_s: cadence_s, elapsed_s: 0, arrivedFraction: 0,
      trajectory: traceLaunchedStream(exit, delivery.velocity, null, groundY) };
    return retargetWallDrop(parcel, vessels);
  });
}

/** Recheck every receiver ahead of the current drop, preserving its launch.
 * Moving glass behind the crossed mouth cannot catch it retroactively. */
export function retargetWallDrop(parcel: PourParcel, vessels: Record<string, VesselState>): PourParcel {
  if (!parcel.pointDrop || parcel.stage !== 'air') return parcel;
  const { exitPos, exitVel } = parcel.trajectory, groundY = parcel.groundY ?? LAB_GEOMETRY.tableTop_scene;
  let trajectory = traceLaunchedStream(exitPos, exitVel, null, groundY), target: VesselState | undefined;
  for (const vessel of Object.values(vessels)) {
    if (vessel.id === parcel.sourceId || vessel.id.startsWith('lesson_vessel_') || !canReceivePour({ ...vessel, isSealed: false })
      || (vesselLiquidUp(vessel)?.[1] ?? -1) < 1 - 1e-8) continue;
    const profile = getWorldVesselProfile(vessel.type, vessel.capacity_ml), mouthY = vessel.position[1] + profile.lipLocal[1];
    const mouthTime = descendingFlightTime(exitPos[1], exitVel[1], mouthY);
    if (mouthTime === null || mouthTime < parcel.elapsed_s - 1e-9
      && (parcel.targetId !== vessel.id || parcel.targetPose !== pourTargetPose(vessel))) continue;
    const candidate = traceLaunchedStream(exitPos, exitVel, { id: vessel.id, position: vessel.position, profile,
      mouthR: profile.mouthR, mouthY, liquidSurfaceY: vessel.position[1] + vesselWorldLiquidSurfaceY(vessel), sealed: vessel.isSealed }, groundY);
    if (candidate.targetVesselId && candidate.timeOfFlight >= parcel.elapsed_s - 1e-9 && candidate.timeOfFlight < trajectory.timeOfFlight) {
      trajectory = candidate; target = vessel;
    }
  }
  return { ...parcel, trajectory, targetId: target?.id ?? null, targetPose: pourTargetPose(target) };
}
