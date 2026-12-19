import { expect, it } from 'vitest';
import * as THREE from 'three';
import { ParticlePool } from '../src/vfx/particles/ParticlePool';
import { advanceBubble } from '../src/vfx/particles/bubbleMotion';

it('recycles expired slots and defers bursts emitted during an update', () => {
  const pool = new ParticlePool(3);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 3);
  expect(pool.spawn({ life: 0 })).toBe(false);
  pool.spawn({ life: 0.01, baseAlpha: 0.15 });
  pool.spawn({ age: -0.15, x: 2 });
  pool.spawn({ x: 3 });
  pool.update(0.1, () => {
    expect(pool.spawn({ x: 4 })).toBe(true);
    return false;
  }, mesh);
  expect(pool.liveCount).toBe(2);
  expect(mesh.count).toBe(0);
  pool.update(0.1, () => true, mesh);
  expect(mesh.count).toBe(2);
  expect(mesh.instanceMatrix.array[12]).toBe(2);
  expect(mesh.instanceMatrix.array[28]).toBe(4);
  expect(pool.particles[0].baseAlpha).toBe(1);
  pool.clear(mesh);
  pool.clear(mesh);
  expect(mesh.visible).toBe(false);
  expect([1, 2, 3, 4].map(x => pool.spawn({ x }))).toEqual([true, true, true, false]);
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose();
});

it('keeps bubble motion consistent across refresh rates and delayed births', () => {
  function sample(hz: number) {
    const pool = new ParticlePool(1);
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 1);
    pool.spawn({ age: -0.017, seed: 1, vx: 0.01, vy: 0.8, vz: -0.01 });
    for (let i = 0; i < hz; i++) pool.update(1 / hz, (p, step) => {
      advanceBubble(p, step);
      return true;
    }, mesh, undefined, false);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
    return pool.particles[0];
  }
  const reference = sample(60);
  for (const hz of [20, 30, 144]) {
    const actual = sample(hz);
    for (const key of ['x', 'y', 'z', 'vy'] as const) expect(actual[key]).toBeCloseTo(reference[key], 10);
  }
});
