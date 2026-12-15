import { ConvectionSystem, type ConvectionCurrentParams } from './ConvectionSystem';
import { vortexHeight, type VortexSurface } from '../../science/liquidVortex';

export interface LiquidMotionParams extends ConvectionCurrentParams {
  /** Normalized imposed stirring, 0..1. No measured rod rpm/torque implied. */
  agitation?: number;
  vortex?: VortexSurface;
}

/** Shared carrier for bubbles and precipitate. A supplied finite-core vortex
 * owns the pressure surface and spin history; the legacy nominal field remains
 * available to callers without a vessel manager. Neither invents vertical lift. */
const ZERO_MOTION: [number, number, number] = [0, 0, 0];

export class LiquidMotionSystem {
  public static sampleVelocityInto(
    x: number,
    y: number,
    z: number,
    params: LiquidMotionParams,
    out: [number, number, number]
  ): [number, number, number] {
    const agitation = params.agitation ?? 0;
    if (
      !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) ||
      !Number.isFinite(agitation) || !Number.isFinite(params.temp_c) ||
      !Number.isFinite(params.ambientTemp_c) || !Number.isFinite(params.heatPower_W) ||
      !Number.isFinite(params.viscosity_mPa_s) || !Number.isFinite(params.radius) ||
      !Number.isFinite(params.liquidBottomY) || !Number.isFinite(params.surfaceY) ||
      agitation < 0 || agitation > 1 || !(params.radius > 0) ||
      params.heatPower_W < 0 || !(params.viscosity_mPa_s > 0) ||
      !(params.surfaceY > params.liquidBottomY)
    ) {
      out[0] = 0; out[1] = 0; out[2] = 0;
      return out;
    }
    const conv = ConvectionSystem.sampleVelocity(x, y, z, params, out);
    if (conv !== out) {
      out[0] = conv[0]; out[1] = conv[1]; out[2] = conv[2];
    }
    if (params.vortex && (!(params.vortex.coreRadius > 0) || !Number.isFinite(params.vortex.angularSpeed_rad_s))) return out;
    if (agitation === 0 && !params.vortex) return out;
    const profile = params.vesselProfile;
    if (profile && (y <= profile.baseY || y >= profile.baseY + profile.H)) return out;
    const radius = profile ? profile.r(y) : params.radius;
    const localSurface = params.vortex ? vortexHeight(x, z, params.vortex) : params.surfaceY;
    if (!(radius > 0) || !Number.isFinite(radius) || y <= params.liquidBottomY || y >= localSurface) return out;
    const radialSquared = (x * x + z * z) / (radius * radius);
    if (radialSquared >= 1) return out;
    const heightFraction = (y - params.liquidBottomY) / (localSurface - params.liquidBottomY);
    const vortex = params.vortex;
    const omega = vortex ? vortex.angularSpeed_rad_s / (1 + (x * x + z * z) / (vortex.coreRadius * vortex.coreRadius))
      * Math.min(1, (1 - radialSquared) / 0.06) * Math.min(1, heightFraction / 0.12)
      : 1.5 * agitation * (1 - radialSquared) ** 2 * Math.sin(Math.PI * heightFraction) ** 2;
    out[0] -= omega * z;
    out[2] += omega * x;
    return out;
  }

  public static sampleVelocity(
    x: number,
    y: number,
    z: number,
    params: LiquidMotionParams,
    out?: [number, number, number]
  ): [number, number, number] {
    if (out) {
      return this.sampleVelocityInto(x, y, z, params, out);
    }
    const alloc: [number, number, number] = [0, 0, 0];
    this.sampleVelocityInto(x, y, z, params, alloc);
    return alloc[0] === 0 && alloc[1] === 0 && alloc[2] === 0 ? ZERO_MOTION : alloc;
  }
}
