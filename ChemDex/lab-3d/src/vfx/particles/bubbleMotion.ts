import type { ParticleState } from './ParticlePool';

// Integrate wobble velocity over the actual lifetime within this frame.
// The speed matches the original 0.003 units per frame at 60 Hz.
export function advanceBubble(p: ParticleState, dt: number) {
  const start = p.age - dt;
  p.x += p.vx * dt + 0.015 * (Math.cos(start * 12 + p.seed) - Math.cos(p.age * 12 + p.seed));
  p.z += p.vz * dt + 0.018 * (Math.sin(p.age * 10 + p.seed) - Math.sin(start * 10 + p.seed));
  p.y += (p.vy + 0.175 * dt) * dt;
  p.vy += 0.35 * dt;
}
