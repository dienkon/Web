/** Seeded gas-jet recoil. The seed belongs to the contact event so playback is
 * repeatable, but neither the direction nor the distance follows an orbit.
 * Scene speeds and jet intervals are illustrative, not measured kinetics. */
export interface SodiumMotion {
  x: number; z: number; vx: number; vz: number; seed: number;
  jetTime: number; jetX: number; jetZ: number;
}

export function createSodiumMotion(key: string): SodiumMotion {
  let seed = 2166136261;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return { x: 0, z: 0, vx: 0, vz: 0, seed: seed >>> 0, jetTime: 0, jetX: 0, jetZ: 0 };
}

export function stepSodiumMotion(m: SodiumMotion, dt: number, boundary: number, activity: number): void {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  if (!(boundary > 0) || !(activity > 0)) { m.x = m.z = m.vx = m.vz = 0; return; }
  const random = () => { m.seed = (Math.imul(m.seed, 1664525) + 1013904223) >>> 0; return m.seed / 4294967296; };
  const clampedActivity = Math.min(2.8, Math.max(0.2, activity));
  for (let remaining = Math.min(dt, 1); remaining > 1e-10;) {
    const h = Math.min(remaining, 1 / 120); remaining -= h;
    m.jetTime -= h;
    if (m.jetTime <= 0) {
      // Rapid asymmetric H2 gas-jet recoil on a low-friction Leidenfrost steam cushion:
      // frequent chaotic direction snaps + sudden high-thrust bursts like real molten Na on water.
      const angle = random() * Math.PI * 2;
      const burstBoost = random() < 0.28 ? 1.65 : 1.0;
      const thrust = (3.4 + random() * 6.4) * clampedActivity * burstBoost;
      m.jetX = Math.cos(angle) * thrust; m.jetZ = Math.sin(angle) * thrust;
      m.jetTime += 0.018 + random() * 0.072;
    }
    // Low Leidenfrost vapor-cushion drag lets the bead whip rapidly across the meniscus
    const drag = Math.exp(-h * 1.45);
    m.vx = (m.vx + m.jetX * h) * drag; m.vz = (m.vz + m.jetZ * h) * drag;
    // Cap peak speed proportionally to vessel boundary so motion stays frantic yet physically crisp
    const maxSpeed = Math.max(1.2, boundary * 5.2 * clampedActivity);
    const speed = Math.hypot(m.vx, m.vz);
    if (speed > maxSpeed) {
      const s = maxSpeed / speed;
      m.vx *= s; m.vz *= s;
    }
    m.x += m.vx * h; m.z += m.vz * h;
    const distance = Math.hypot(m.x, m.z);
    if (distance > boundary) {
      const nx = m.x / distance, nz = m.z / distance;
      m.x = nx * boundary; m.z = nz * boundary;
      const outward = m.vx * nx + m.vz * nz;
      if (outward > 0) {
        // Elastic meniscus/wall bounce + tangential glancing kick so the globule never stalls on glass
        const tx = -nz, tz = nx;
        const glance = (random() - 0.5) * 1.8 * clampedActivity;
        m.vx = m.vx - 1.84 * outward * nx + tx * glance;
        m.vz = m.vz - 1.84 * outward * nz + tz * glance;
      }
      m.jetTime = 0; // rim collision exposes a fresh reaction face immediately
    }
  }
}
