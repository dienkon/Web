import * as THREE from 'three';
import type { PourParcel } from '../../engine/pourTransport';
import type { VesselState } from '../../types/chemistry';
import { surfaceDropFrame } from '../../engine/surfaceDropTransport';
import { WALL_CONTACT_ANGLE } from '../../science/wallDropletGeometry';
import { CENTIMETERS_PER_SCENE_UNIT } from '../../science/sceneUnits';

/** One volume-correct batch of supported caps, read from transport ownership.
 * Shape/pose writes never advance motion, including while paused. */
export class SurfaceDropGeometry extends THREE.BufferGeometry {
  private unit: THREE.SphereGeometry;
  private unitVolume = 0;
  private capacity = 0;
  private q = new THREE.Quaternion();
  private vector = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private axis = new THREE.Vector3(0, 0, 1);
  private color = new THREE.Color();
  private rendered: { id: string; volume: number; color: string; position: number[]; normal: number[] }[] = [];
  constructor() {
    super();
    const unit = this.unit = new THREE.SphereGeometry(1, 12, 8, 0, 2 * Math.PI, 0, WALL_CONTACT_ANGLE);
    unit.translate(0, -Math.cos(WALL_CONTACT_ANGLE), 0); unit.rotateX(Math.PI / 2);
    const count = unit.attributes.position.count;
    for (const name of ['position', 'normal']) {
      const values = new Float32Array((count + 1) * 3); values.set(unit.attributes[name].array);
      if (name === 'normal') values[count * 3 + 2] = -1;
      unit.setAttribute(name, new THREE.BufferAttribute(values, 3));
    }
    const indices = Array.from(unit.index!.array);
    for (let i = 0; i < 12; i++) indices.push(count, 8 * 13 + i + 1, 8 * 13 + i);
    unit.setIndex(indices);
    const p = unit.attributes.position;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3);
      this.unitVolume += (p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c))
        + p.getY(a) * (p.getZ(b) * p.getX(c) - p.getX(b) * p.getZ(c))
        + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c))) / 6;
    }
    this.unitVolume = Math.abs(this.unitVolume);
  }
  update(parcels: readonly PourParcel[], vessels: Record<string, VesselState>) {
    const live = parcels.filter(p => p.stage === 'surface' && p.surfaceDrop && p.sample.volume_ml > 0);
    if (!live.length) { this.setDrawRange(0, 0); this.rendered = []; return; }
    const frames = live.map(p => surfaceDropFrame(p, vessels[p.targetId!]));
    if (live.length === this.rendered.length && live.every((p, i) => {
      const old = this.rendered[i], frame = frames[i];
      return old.id === p.id && old.volume === p.sample.volume_ml && old.color === p.sample.color
        && frame.position.every((v, axis) => v === old.position[axis]) && frame.normal.every((v, axis) => v === old.normal[axis]);
    })) return;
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
      const frame = frames[i];
      this.q.setFromUnitVectors(this.axis, this.normal.fromArray(frame.normal)); this.color.set(parcel.sample.color);
      const scale = Math.cbrt(parcel.sample.volume_ml / (CENTIMETERS_PER_SCENE_UNIT ** 3 * this.unitVolume));
      for (let j = 0; j < count; j++) {
        this.vector.fromBufferAttribute(unit.attributes.position as THREE.BufferAttribute, j).multiplyScalar(scale).applyQuaternion(this.q);
        this.normal.fromBufferAttribute(unit.attributes.normal as THREE.BufferAttribute, j).applyQuaternion(this.q);
        for (let axis = 0; axis < 3; axis++) {
          const k = (i * count + j) * 3 + axis;
          positions[k] = frame.position[axis] + this.vector.getComponent(axis);
          normals[k] = this.normal.getComponent(axis);
          colors[k] = axis === 0 ? this.color.r : axis === 1 ? this.color.g : this.color.b;
        }
      }
    });
    this.rendered = live.map((p, i) => ({ id: p.id, volume: p.sample.volume_ml, color: p.sample.color,
      position: frames[i].position, normal: frames[i].normal }));
    for (const name of ['position', 'normal', 'color']) this.attributes[name].needsUpdate = true;
  }
  override dispose() { this.unit.dispose(); super.dispose(); }
}
