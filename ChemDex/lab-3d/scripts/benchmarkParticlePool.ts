import * as THREE from 'three';
import { ParticlePool } from '../src/vfx/particles/ParticlePool';

for (const [capacity, live] of [[128, 8], [128, 128], [512, 12]]) {
  const pool = new ParticlePool(capacity);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), capacity);
  const keep = () => true;
  for (let i = 0; i < live; i++) pool.spawn({ life: 1e6, vy: 0.1 });
  const samples = [];
  for (let trial = 0; trial < 10; trial++) {
    const start = performance.now();
    for (let i = 0; i < 10000; i++) pool.update(1 / 60, keep, mesh);
    samples.push((performance.now() - start) / 10);
  }
  console.log({ capacity, live, medianUs: samples.slice(1).sort((a, b) => a - b)[4] });
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose();
}
