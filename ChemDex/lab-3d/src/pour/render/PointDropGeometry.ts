import * as THREE from 'three';
import type { PourParcel } from '../../engine/pourTransport';
import { pourPositionAt } from '../../engine/pourTransport';
import { CENTIMETERS_PER_SCENE_UNIT } from '../../science/sceneUnits';

/** Finite drops share the stream draw call and the engine-owned flight age.
 * Normalize the closed triangulated sphere to the actual carried volume. */
export class PointDropGeometry extends THREE.BufferGeometry {
  private unit: THREE.SphereGeometry;
  private unitVolume = 0;
  private capacity = 0;
  private color = new THREE.Color();
  constructor() {
    super();
    this.unit = new THREE.SphereGeometry(1, 12, 8);
    const p = this.unit.attributes.position, indices = this.unit.index!;
    for (let i = 0; i < indices.count; i += 3) {
      const a = indices.getX(i), b = indices.getX(i + 1), c = indices.getX(i + 2);
      this.unitVolume += (p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c))
        + p.getY(a) * (p.getZ(b) * p.getX(c) - p.getX(b) * p.getZ(c))
        + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c))) / 6;
    }
    this.unitVolume = Math.abs(this.unitVolume);
  }
  update(parcels: readonly PourParcel[]) {
    const live = parcels.filter(p => p.pointDrop && p.stage === 'air' && p.arrivedFraction < 1 && p.sample.volume_ml > 0);
    const unit = this.unit, count = unit.attributes.position.count, indices = unit.index!;
    if (live.length > this.capacity) {
      super.dispose(); this.capacity = Math.max(16, 2 ** Math.ceil(Math.log2(live.length)));
      for (const name of ['position', 'normal', 'color']) this.setAttribute(name,
        new THREE.BufferAttribute(new Float32Array(this.capacity * count * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const index = new Uint32Array(this.capacity * indices.count);
      for (let i = 0; i < this.capacity; i++) for (let j = 0; j < indices.count; j++) index[i * indices.count + j] = i * count + indices.getX(j);
      this.setIndex(new THREE.BufferAttribute(index, 1));
    }
    this.setDrawRange(0, live.length * indices.count);
    if (!live.length) return;
    const positions = this.attributes.position.array as Float32Array, normals = this.attributes.normal.array as Float32Array,
      colors = this.attributes.color.array as Float32Array;
    live.forEach((parcel, i) => {
      const center = pourPositionAt(parcel.trajectory, parcel.elapsed_s);
      const radius = Math.cbrt(parcel.sample.volume_ml / (CENTIMETERS_PER_SCENE_UNIT ** 3 * this.unitVolume));
      this.color.set(parcel.sample.color);
      for (let j = 0; j < count; j++) for (let axis = 0; axis < 3; axis++) {
        const k = (i * count + j) * 3 + axis;
        positions[k] = center[axis] + radius * unit.attributes.position.array[j * 3 + axis];
        normals[k] = unit.attributes.normal.array[j * 3 + axis];
        colors[k] = axis === 0 ? this.color.r : axis === 1 ? this.color.g : this.color.b;
      }
    });
    for (const name of ['position', 'normal', 'color']) this.attributes[name].needsUpdate = true;
  }
  override dispose() { this.unit.dispose(); super.dispose(); }
}
