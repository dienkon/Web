import { Color } from 'three';
import type { VortexSurface } from '../../science/liquidVortex';
import { SuspensionDensityField, type SuspensionParcels } from './SuspensionDensityField';

export interface LiquidAppearanceInput {
  color: string;
  turbidity: number;
  radius: number;
  baseY: number;
  fillY: number;
  contact?: readonly number[];
  contactColor?: string;
  /** Changes on a fresh impact, including a second drop of the same reagent. */
  contactId?: number;
  contactStrength?: number;
  reactionRate_s1?: number;
  agitation?: number;
  vortex?: VortexSurface;
  suspensions?: ReadonlyMap<string, SuspensionParcels>;
}
const N = 12, CHANNELS = 4;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

/** Transient optical transport, not a second chemistry/concentration ledger.
 * Chemistry supplies the endpoint. A contact jet, shared vortex and coarse
 * dispersion carry the appearance there continuously at a fixed 30 Hz.
 * The small RGBA atlas is linear RGB plus suspended-solid optical density. */
export class LiquidAppearanceField {
  readonly size = N;
  readonly pixels = new Uint8Array(N * N * N * CHANNELS);
  private values = new Float32Array(this.pixels.length);
  private next = new Float32Array(this.pixels.length);
  private target = new Color();
  private feed = new Color();
  private ready = false;
  private accumulator = 0;
  private lastContact?: readonly number[];
  private contactId?: number;
  private jetAge_s = 0;
  private feeding = false;
  // One backtrace for the entire vertical column. Horizontal vortex speed is depth independent.
  private readonly offsets = new Uint16Array(N * N);
  private readonly weights = new Float64Array(N * N * 4);
  private readonly jetX = new Float64Array(N);
  private idle_s = 0;
  private age_s = 0;
  private endpointKey = '';
  private settled = true;
  private suspension = new SuspensionDensityField(N);
  private suspensionAccumulator = 0;
  private hasSpatialSuspension = false;
  get suspensionOptics() { return this.suspension.optical; }
  get usesSpatialSuspension() { return this.hasSpatialSuspension; }
  suspensionRevision = 0;
  revision = 0;
  radius = 1;
  baseY = 0;
  depth = 1;
  reset() { this.ready = false; this.accumulator = this.age_s = this.idle_s = this.suspensionAccumulator = 0; this.lastContact = undefined; this.contactId = undefined; this.feeding = false; this.jetAge_s = 0; this.settled = true; this.endpointKey = ''; this.hasSpatialSuspension = false; }
  advance(dt: number, input: LiquidAppearanceInput) {
    if (![dt, input.radius, input.baseY, input.fillY, input.turbidity].every(Number.isFinite)
      || dt < 0 || input.radius <= 0 || input.fillY <= input.baseY) return;
    this.radius = input.radius; this.baseY = input.baseY; this.depth = input.fillY - input.baseY;
    let dirty = false;
    this.target.set(input.color);
    const key = `${input.color}:${Math.round(clamp(input.turbidity) * 255)}:${input.contact ? input.contactColor ?? '' : ''}`;
    this.feed.set(input.contactColor ?? input.color);
    if (!this.ready) {
      for (let i = 0; i < this.values.length; i += 4) this.values.set([this.target.r, this.target.g, this.target.b, clamp(input.turbidity)], i);
      this.ready = true; dirty = true;
      this.endpointKey = key;
    }
    if (!(dt > 0)) { if (dirty) this.publish(); return; }
    const contact = input.contact;
    const incoming = contact?.length === 3 && contact.every(Number.isFinite);
    if (incoming) {
      if (!this.feeding || input.contactId !== this.contactId || !this.lastContact ||
          Math.hypot(contact[0] - this.lastContact[0], contact[2] - this.lastContact[2]) > this.radius * 0.15) {
        this.jetAge_s = 0;
        if (this.settled) this.age_s = 0;
        this.settled = false;
      }
      this.lastContact = contact;
      this.contactId = input.contactId;
    }
    if (!incoming && this.settled) this.lastContact = undefined;
    this.feeding = incoming;
    if (key !== this.endpointKey) { if (this.settled) this.age_s = 0; this.settled = false; this.endpointKey = key; }
    if (!this.settled) {
      this.accumulator += dt;
      while (this.accumulator >= 1 / 30 - 1e-10) {
        dirty = this.step(1 / 30, input) || dirty; this.accumulator = Math.max(0, this.accumulator - 1 / 30);
      }
    }
    if (input.suspensions?.size || this.hasSpatialSuspension) {
      this.suspensionAccumulator += dt;
      if (this.suspensionAccumulator >= 1 / 15 - 1e-10) {
        this.suspensionAccumulator %= 1 / 15;
        this.suspension.update(input.suspensions?.values() ?? [], this.radius, this.baseY, this.depth);
        this.hasSpatialSuspension = !!input.suspensions?.size;
        this.suspensionRevision++;
        let changed = false;
        for (let i = 0; i < this.suspension.opacity.length; i++) {
          const alpha = this.suspension.opacity[i], index = i * 4 + 3;
          changed ||= Math.round(alpha * 255) !== this.pixels[index];
          this.values[index] = alpha;
        }
        dirty ||= changed;
      }
    }
    // Only the last substep is ever sampled by the GPU.
    if (dirty) this.publish();
  }
  /** Normalized coordinates, also used by the shader atlas sampler. */
  sample(x: number, y: number, z: number, channel = 0) {
    const gx = clamp(x) * (N - 1), gy = clamp(y) * (N - 1), gz = clamp(z) * (N - 1);
    const ix = Math.min(N - 2, Math.floor(gx)), iy = Math.min(N - 2, Math.floor(gy)), iz = Math.min(N - 2, Math.floor(gz));
    const fx = gx - ix, fy = gy - iy, fz = gz - iz;
    let value = 0;
    for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++)
      value += this.values[((iy + dy) * N * N + (iz + dz) * N + ix + dx) * 4 + channel]
        * (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
    return value;
  }
  private step(dt: number, input: LiquidAppearanceInput) {
    this.age_s += dt;
    this.jetAge_s += dt;
    this.idle_s = this.feeding ? 0 : this.idle_s + dt;
    if (this.idle_s > 2.5) this.lastContact = undefined;
    const stir = clamp(input.agitation ?? 0), vortex = input.vortex;
    const source = this.lastContact ?? [0, input.fillY, 0];
    const sx = clamp(source[0] / this.radius, -0.8, 0.8) * this.radius;
    const sz = clamp(source[2] / this.radius, -0.8, 0.8) * this.radius;
    const sy = clamp((source[1] - this.baseY) / this.depth);
    // A submerged jet broadens as it entrains liquid. Unresolved recirculation
    // relaxes the bulk only after the local front has had time to establish.
    const recirculation = this.lastContact && this.age_s > 0.65 ? 0.28 + stir * 0.65 : this.lastContact ? 0 : 0.8;
    const diffusion = 0.09 + stir * 0.18 + (input.contact ? 0.07 : 0);
    const e0 = this.target.r, e1 = this.target.g, e2 = this.target.b, e3 = clamp(input.turbidity);
    const f0 = this.feed.r, f1 = this.feed.g, f2 = this.feed.b;
    const hasSuspensions = !!input.suspensions?.size;
    const hasContact = this.feeding;
    const hasContactColor = !!(hasContact && input.contactColor);
    const jetBaseRate = hasContact ? 18 : this.lastContact ? 5 * Math.exp(-this.idle_s / 1.5) : 0;
    const feedDecay = 7 + Math.max(0, input.reactionRate_s1 ?? 0) * 1.5;

    const invN1 = 1 / (N - 1);
    const strideY = N * N * 4;
    const strideZ = N * 4;
    const values = this.values, next = this.next;
    let changed = false, maximumError = 0;

    const { weights, offsets, jetX } = this;
    const rotating = vortex && Math.abs(vortex.angularSpeed_rad_s) > 1e-6 && vortex.coreRadius > 0;
    if (rotating) {
      const ratio = (this.radius / vortex.coreRadius) ** 2;
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        const i = z * N + x, j = i * 4, px = x * invN1 * 2 - 1, pz = z * invN1 * 2 - 1;
        const angle = -vortex.angularSpeed_rad_s * dt / (1 + (px * px + pz * pz) * ratio);
        const cs = Math.cos(angle), sn = Math.sin(angle);
        const gx = clamp((px * cs - pz * sn + 1) * 0.5) * (N - 1);
        const gz = clamp((px * sn + pz * cs + 1) * 0.5) * (N - 1);
        const ix = Math.min(N - 2, gx | 0), iz = Math.min(N - 2, gz | 0);
        const fx = gx - ix, fz = gz - iz;
        offsets[i] = iz * strideZ + ix * 4;
        weights[j] = (1 - fx) * (1 - fz); weights[j + 1] = fx * (1 - fz);
        weights[j + 2] = (1 - fx) * fz; weights[j + 3] = fx * fz;
      }
    }
    // Finite penetration of the optical front. Approximate entrainment in radii/s,
    // independent of the time scale or the number of rendered frames.
    const reach = this.jetAge_s * (1.4 + 1.8 * stir) * this.radius / this.depth;
    const uniformBlend = -Math.expm1(-recirculation * dt);
    for (let y = 0; y < N; y++) {
      const ny = y * invN1;
      const below = sy > ny ? sy - ny : 0;
      const width = this.radius * (0.13 + below * 0.18);
      const invTwoWidthSq = 1 / (2 * width * width);
      const front = clamp((reach - below) * (N - 1) + 0.5);
      const yJet = jetBaseRate && ny <= sy + 0.08 ? front * Math.exp(-below * 1.8) : 0;
      if (yJet) for (let x = 0; x < N; x++) {
        const dx = (x * invN1 * 2 - 1) * this.radius - sx;
        jetX[x] = Math.exp(-dx * dx * invTwoWidthSq);
      }
      const yFeed = hasContactColor ? Math.exp(-below * feedDecay) * clamp(input.contactStrength ?? 1) : 0;
      const yOff = y * strideY;
      const yPlus = y < N - 1 ? strideY : 0;
      const yMinus = y > 0 ? strideY : 0;

      for (let z = 0; z < N; z++) {
        const nz = z * invN1;
        const pz = (nz * 2 - 1) * this.radius;
        const rowRate = yJet ? Math.exp(-((pz - sz) ** 2) * invTwoWidthSq) * yJet * jetBaseRate : 0;
        const zOff = yOff + z * strideZ;
        const zPlus = z < N - 1 ? strideZ : 0;
        const zMinus = z > 0 ? strideZ : 0;

        for (let x = 0; x < N; x++) {
          const i = zOff + x * 4;
          const xPlus = x < N - 1 ? 4 : 0;
          const xMinus = x > 0 ? 4 : 0;

          const sourceRate = rowRate * jetX[x];
          const feedFraction = yFeed > 0 ? yFeed * sourceRate / Math.max(1e-12, sourceRate + recirculation) : 0;
          const blend = sourceRate > 1e-9 ? -Math.expm1(-(sourceRate + recirculation) * dt) : uniformBlend;

          // Fast bilinear sample on horizontal slice y (ny is exact grid index y!)
          let c0: number, c1: number, c2: number, c3: number;
          if (!rotating) {
            c0 = values[i]; c1 = values[i + 1]; c2 = values[i + 2]; c3 = values[i + 3];
          } else {
            const col = z * N + x, w = col * 4;
            const w00 = weights[w], w10 = weights[w + 1], w01 = weights[w + 2], w11 = weights[w + 3];
            const i00 = yOff + offsets[col];
            const i10 = i00 + 4, i01 = i00 + strideZ, i11 = i01 + 4;
            c0 = values[i00] * w00 + values[i10] * w10 + values[i01] * w01 + values[i11] * w11;
            c1 = values[i00 + 1] * w00 + values[i10 + 1] * w10 + values[i01 + 1] * w01 + values[i11 + 1] * w11;
            c2 = values[i00 + 2] * w00 + values[i10 + 2] * w10 + values[i01 + 2] * w01 + values[i11 + 2] * w11;
            c3 = values[i00 + 3] * w00 + values[i10 + 3] * w10 + values[i01 + 3] * w01 + values[i11 + 3] * w11;
          }

          // Unrolled 4-channel dispersion + relaxation (zero array/closure allocations)
          const inv6 = 1 / 6;
          const n0 = (values[i + xPlus] + values[i - xMinus] + values[i + yPlus] + values[i - yMinus] + values[i + zPlus] + values[i - zMinus]) * inv6;
          const d0 = c0 + (n0 - c0) * diffusion;
          const v0 = clamp(d0 + (e0 + (f0 - e0) * feedFraction - d0) * blend);
          next[i] = v0;
          if (Math.abs(v0 - values[i]) > 1 / 1024) changed = true;
          const err0 = Math.abs(v0 - e0); if (err0 > maximumError) maximumError = err0;

          const i1 = i + 1;
          const n1 = (values[i1 + xPlus] + values[i1 - xMinus] + values[i1 + yPlus] + values[i1 - yMinus] + values[i1 + zPlus] + values[i1 - zMinus]) * inv6;
          const d1 = c1 + (n1 - c1) * diffusion;
          const v1 = clamp(d1 + (e1 + (f1 - e1) * feedFraction - d1) * blend);
          next[i1] = v1;
          if (Math.abs(v1 - values[i1]) > 1 / 1024) changed = true;
          const err1 = Math.abs(v1 - e1); if (err1 > maximumError) maximumError = err1;

          const i2 = i + 2;
          const n2 = (values[i2 + xPlus] + values[i2 - xMinus] + values[i2 + yPlus] + values[i2 - yMinus] + values[i2 + zPlus] + values[i2 - zMinus]) * inv6;
          const d2 = c2 + (n2 - c2) * diffusion;
          const v2 = clamp(d2 + (e2 + (f2 - e2) * feedFraction - d2) * blend);
          next[i2] = v2;
          if (Math.abs(v2 - values[i2]) > 1 / 1024) changed = true;
          const err2 = Math.abs(v2 - e2); if (err2 > maximumError) maximumError = err2;

          const i3 = i + 3;
          if (hasSuspensions) {
            next[i3] = values[i3];
          } else {
            const n3 = (values[i3 + xPlus] + values[i3 - xMinus] + values[i3 + yPlus] + values[i3 - yMinus] + values[i3 + zPlus] + values[i3 - zMinus]) * inv6;
            const d3 = c3 + (n3 - c3) * diffusion;
            const v3 = clamp(d3 + (e3 - d3) * blend);
            next[i3] = v3;
            if (Math.abs(v3 - values[i3]) > 1 / 1024) changed = true;
            const err3 = Math.abs(v3 - e3); if (err3 > maximumError) maximumError = err3;
          }
        }
      }
    }
    this.values = next; this.next = values;
    if (maximumError < 1 / 512 && !(hasContactColor && this.jetAge_s < 0.15)) this.settled = true;
    return changed;
  }
  private publish() { for (let i = 0; i < this.pixels.length; i++) this.pixels[i] = Math.round(clamp(this.values[i]) * 255); this.revision++; }
}
