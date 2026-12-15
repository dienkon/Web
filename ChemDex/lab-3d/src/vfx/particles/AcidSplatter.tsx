import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useQualityStore, QUALITY_CONFIGS } from '../quality';
import { vfxBus } from '../bus';
import { useAppStore } from '../../store/useAppStore';
import { labSound } from '../../utils/audio';
import { LAB_PHYSICS } from '../../engine/interactionEngine';
import { simulationFrameDt } from '../../core/clock';
import { PRNG } from '../../core/rng';
import { advanceSplatterFlight, advanceSplatterBounce } from '../../science/splatterFlight';
import { NOOP_RAYCAST } from '../../utils/raycast';

const TABLE_SURFACE_Y = LAB_PHYSICS.TABLE_SURFACE_Y;
const MAX_TRAIL_STEPS = 4;

interface QueuedSplatterVolley {
  delay_s: number;
  origin: [number, number, number];
  count: number;
  speed: number;
  colorHex: string;
  isAcid: boolean;
  substances: string[];
}

interface DropletProjectile {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  colorHex: string;
  isAcid: boolean;
  substances: string[];
  life: number;
  maxLife: number;
  history: Array<[number, number, number]>;
}

interface BounceDroplet {
  delay_s: number;
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export const AcidSplatter = React.memo(function AcidSplatter() {
  const rng = useMemo(() => new PRNG(), []);
  const simulationTime = useRef(0);
  const effectiveTier = useQualityStore((state) => state.effectiveTier);
  const multiplier = QUALITY_CONFIGS[effectiveTier].particleMultiplier;

  const maxDroplets = useMemo(() => {
    return Math.max(48, Math.floor((effectiveTier === 'high' || effectiveTier === 'ultra' ? 110 : effectiveTier === 'medium' ? 75 : 48) * multiplier));
  }, [effectiveTier, multiplier]);

  const maxTrails = maxDroplets * MAX_TRAIL_STEPS;
  const maxBounces = maxDroplets * 2;

  const dropletMeshRef = useRef<THREE.InstancedMesh>(null);
  const trailMeshRef = useRef<THREE.InstancedMesh>(null);
  const bounceMeshRef = useRef<THREE.InstancedMesh>(null);
  const hasLiveParticlesRef = useRef(false);
  const queuedVolleysRef = useRef<QueuedSplatterVolley[]>([]);

  // Preallocated glyph slots; trajectory samples still allocate on the CPU.
  const projectiles = useMemo<DropletProjectile[]>(() => {
    return Array.from({ length: maxDroplets }, () => ({
      active: false,
      x: 0,
      y: -9999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.02,
      r: 1,
      g: 1,
      b: 1,
      alpha: 1,
      colorHex: '#fca5a5',
      isAcid: false,
      substances: [],
      life: 0,
      maxLife: 2.5,
      history: [],
    }));
  }, [maxDroplets]);

  const bounces = useMemo<BounceDroplet[]>(() => {
    return Array.from({ length: maxBounces }, () => ({
      delay_s: 0,
      active: false,
      x: 0,
      y: -9999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.015,
      r: 1,
      g: 1,
      b: 1,
      alpha: 1,
      life: 0,
      maxLife: 0.4,
    }));
  }, [maxBounces]);

  // Scratch objects for zero allocations
  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _quat = useMemo(() => new THREE.Quaternion(), []);
  const _scale = useMemo(() => new THREE.Vector3(), []);
  const _mat4 = useMemo(() => new THREE.Matrix4(), []);
  const _up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const _vDir = useMemo(() => new THREE.Vector3(), []);
  const _color = useMemo(() => new THREE.Color(), []);
  const _whiteColor = useMemo(() => new THREE.Color('#ffffff'), []);
  const lastSoundTime = useRef(-Infinity);

  // Initialize instanced meshes
  useEffect(() => {
    _pos.set(0, -9999, 0);
    _scale.set(0, 0, 0);
    _quat.identity();
    _mat4.compose(_pos, _quat, _scale);

    // Initialize packed counts to 0 and pre-allocate instanceColor so first splatter never recompiles shader
    if (dropletMeshRef.current) {
      dropletMeshRef.current.count = 0;
      for (let i = 0; i < maxDroplets; i++) {
        dropletMeshRef.current.setMatrixAt(i, _mat4);
        dropletMeshRef.current.setColorAt(i, _whiteColor);
      }
      dropletMeshRef.current.instanceMatrix.needsUpdate = true;
      if (dropletMeshRef.current.instanceColor) dropletMeshRef.current.instanceColor.needsUpdate = true;
    }
    if (trailMeshRef.current) {
      trailMeshRef.current.count = 0;
      for (let i = 0; i < maxTrails; i++) {
        trailMeshRef.current.setMatrixAt(i, _mat4);
        trailMeshRef.current.setColorAt(i, _whiteColor);
      }
      trailMeshRef.current.instanceMatrix.needsUpdate = true;
      if (trailMeshRef.current.instanceColor) trailMeshRef.current.instanceColor.needsUpdate = true;
    }
    if (bounceMeshRef.current) {
      bounceMeshRef.current.count = 0;
      for (let i = 0; i < maxBounces; i++) {
        bounceMeshRef.current.setMatrixAt(i, _mat4);
        bounceMeshRef.current.setColorAt(i, _whiteColor);
      }
      bounceMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bounceMeshRef.current.instanceColor) bounceMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [maxDroplets, maxTrails, maxBounces, _mat4, _pos, _quat, _scale]);

  // Helper to spawn a bounce splash droplet upon landing
  const spawnBounce = (x: number, z: number, r: number, g: number, b: number, delay_s: number) => {
    const slot = bounces.find(b => !b.active);
    if (!slot) return;

    const angle = rng.next() * Math.PI * 2;
    const speed = 0.32 + rng.next() * 0.58;
    slot.active = true;
    slot.delay_s = delay_s;
    slot.x = x;
    slot.y = TABLE_SURFACE_Y + 0.006;
    slot.z = z;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = 0.14 + rng.next() * 0.28;
    slot.vz = Math.sin(angle) * speed;
    slot.size = 0.016 + rng.next() * 0.016;
    slot.r = r;
    slot.g = g;
    slot.b = b;
    slot.alpha = 0.90;
    slot.life = 0;
    slot.maxLife = 0.30 + rng.next() * 0.20;
    hasLiveParticlesRef.current = true;
  };

  // Helper to spawn projectile droplets
  const spawnSplatter = (
    origin: [number, number, number],
    count: number,
    baseSpeed: number,
    colorHex: string,
    isAcid: boolean,
    substances: string[]
  ) => {
    if (![...origin, count, baseSpeed].every(Number.isFinite) || count <= 0 || baseSpeed < 0) return;
    // Realistic glistening clear-frothy acid/water spray droplets (crisp specular highlights
    // visible over both dark epoxy bench and light tile wall without unnatural yellow tint).
    const col = new THREE.Color(isAcid ? '#eef6ff' : colorHex);
    let spawned = 0;

    for (let i = 0; i < maxDroplets && spawned < count; i++) {
      const p = projectiles[i];
      if (p.active) continue;

      // Wide dramatic outward fountain spray so droplets arc cleanly over the vessel rim onto the bench.
      const theta = rng.next() * Math.PI * 2;
      const elevation = 0.28 + rng.next() * 0.56;
      const horizFrac = Math.sqrt(Math.max(0.04, 1 - elevation * elevation));
      const speed = baseSpeed * (0.58 + rng.next() * 0.65);

      p.active = true;
      p.x = origin[0] + (rng.next() - 0.5) * 0.16;
      p.y = origin[1];
      p.z = origin[2] + (rng.next() - 0.5) * 0.16;
      p.vx = Math.cos(theta) * horizFrac * speed;
      p.vy = elevation * speed;
      p.vz = Math.sin(theta) * horizFrac * speed;
      p.size = isAcid ? (0.022 + rng.next() * 0.024) : (0.018 + rng.next() * 0.018);
      p.r = col.r;
      p.g = col.g;
      p.b = col.b;
      p.alpha = 0.96;
      p.colorHex = colorHex;
      p.isAcid = isAcid;
      p.substances = substances;
      p.life = 0;
      p.maxLife = 2.6;
      p.history = [[p.x, p.y, p.z]];

      spawned++;
    }
    if (spawned > 0) hasLiveParticlesRef.current = true;
  };

  // One explicit liquid-presentation channel. A flash/explosion alone does
  // not prove that any liquid was ejected.
  useEffect(() => {
    const unsubAcid = vfxBus.on('acid:splatter', (e) => {
      const rawCount = e.count ?? 72;
      if (!Number.isFinite(rawCount) || rawCount <= 0) return;
      const burstCount = Math.floor(rawCount * multiplier);
      if (burstCount <= 0) return;
      const speed = e.speed ?? 4.8;
      const colorHex = e.color || '#fde68a';
      const isAcid = e.isAcid ?? false;
      const subs = e.substances ?? [];
      spawnSplatter(e.position, burstCount, speed, colorHex, isAcid, subs);
      // For violent corrosive acid flash-boiling, queue two rapid secondary eruption volleys
      // so the beaker visibly spits boiling acid jets outward over ~1.4s instead of a 1-frame pop!
      if (isAcid && burstCount >= 8) {
        queuedVolleysRef.current.push(
          { delay_s: 0.18, origin: [...e.position], count: Math.max(8, Math.floor(burstCount * 0.65)), speed: speed * 0.92, colorHex, isAcid, substances: subs },
          { delay_s: 0.42, origin: [...e.position], count: Math.max(6, Math.floor(burstCount * 0.45)), speed: speed * 0.78, colorHex, isAcid, substances: subs },
        );
        hasLiveParticlesRef.current = true;
      }
    });

    return () => {
      unsubAcid();
    };
  }, [multiplier]);

  useFrame((_, delta) => {
    if (!hasLiveParticlesRef.current && queuedVolleysRef.current.length === 0) return;
    const dt = simulationFrameDt(delta, useAppStore.getState());
    if (dt <= 0) return;

    // Drain any staggered secondary eruption volleys on simulation clock
    if (queuedVolleysRef.current.length > 0) {
      for (let q = queuedVolleysRef.current.length - 1; q >= 0; q--) {
        const v = queuedVolleysRef.current[q];
        v.delay_s -= dt;
        if (v.delay_s <= 0) {
          queuedVolleysRef.current.splice(q, 1);
          spawnSplatter(v.origin, v.count, v.speed, v.colorHex, v.isAcid, v.substances);
        }
      }
    }

    const startTime = simulationTime.current;
    simulationTime.current += dt;
    let activeProjectileCount = 0;
    let trailIndex = 0;

    // 1. Update Ballistic Flying Droplets (packed into 0..activeProjectileCount-1 — zero inactive GPU work!)
    for (let i = 0; i < maxDroplets; i++) {
      const p = projectiles[i];
      if (!p.active) continue;

      const flight = advanceSplatterFlight(p, dt, TABLE_SURFACE_Y);
      p.x = flight.x; p.y = flight.y; p.z = flight.z;
      p.vx = flight.vx; p.vy = flight.vy; p.vz = flight.vz;
      p.life += flight.elapsed_s;
      const speed = Math.hypot(p.vx, p.vy, p.vz);

      // Store trajectory point history for subtle mist wake
      p.history.push([p.x, p.y, p.z]);
      if (p.history.length > MAX_TRAIL_STEPS) {
        p.history.shift();
      }

      // Check Table Collision (Landing & Spattering onto Workbench Surface)
      if (flight.hit) {
        p.active = false;

        // Read-only presentation. Shatter/pour inventory already owns the
        // finite released matter; quality-dependent glyphs cannot add it again.

        // Spawn secondary capillary bounce droplets scattering outward
        const numBounces = 2 + Math.floor(rng.next() * 2);
        for (let b = 0; b < numBounces; b++) {
          spawnBounce(p.x, p.z, p.r, p.g, p.b, flight.elapsed_s);
        }

        // Play audio impact sizzle and splash
        const impactTime = startTime + flight.elapsed_s;
        if (impactTime - lastSoundTime.current >= 0.12) {
          labSound.playDroplet();
          lastSoundTime.current = impactTime;
        }
        continue;
      }

      // Exceeded max life
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      // Render flying teardrop liquid droplet gently elongated along velocity vector
      _pos.set(p.x, p.y, p.z);
      if (speed > 1e-4) {
        _vDir.set(p.vx / speed, p.vy / speed, p.vz / speed);
        _quat.setFromUnitVectors(_up, _vDir);
      } else {
        _quat.identity();
      }

      const stretch = 1.0 + Math.min(1.55, speed * 0.22);
      const radialPinch = 1.0 / Math.sqrt(stretch);
      _scale.set(p.size * radialPinch, p.size * stretch, p.size * radialPinch);
      _mat4.compose(_pos, _quat, _scale);

      if (dropletMeshRef.current) {
        dropletMeshRef.current.setMatrixAt(activeProjectileCount, _mat4);
        _color.setRGB(p.r, p.g, p.b);
        dropletMeshRef.current.setColorAt(activeProjectileCount, _color);
      }
      activeProjectileCount++;

      // Render subtle fine spray wake droplets along parabolic arc
      for (let h = 0; h < p.history.length - 1; h++) {
        if (trailIndex >= maxTrails) break;
        const pt = p.history[h];
        const ageFrac = (h + 1) / p.history.length;
        const trailR = p.size * (0.28 + ageFrac * 0.42);

        _pos.set(pt[0], pt[1], pt[2]);
        _scale.set(trailR, trailR, trailR);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);

        if (trailMeshRef.current) {
          trailMeshRef.current.setMatrixAt(trailIndex, _mat4);
          _color.setRGB(p.r, p.g, p.b).lerp(_whiteColor, 0.55);
          trailMeshRef.current.setColorAt(trailIndex, _color);
        }
        trailIndex++;
      }
    }

    if (trailMeshRef.current) {
      trailMeshRef.current.count = trailIndex;
      trailMeshRef.current.visible = trailIndex > 0;
      if (trailIndex > 0) {
        trailMeshRef.current.instanceMatrix.needsUpdate = true;
        if (trailMeshRef.current.instanceColor) trailMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (dropletMeshRef.current) {
      dropletMeshRef.current.count = activeProjectileCount;
      dropletMeshRef.current.visible = activeProjectileCount > 0;
      if (activeProjectileCount > 0) {
        dropletMeshRef.current.instanceMatrix.needsUpdate = true;
        if (dropletMeshRef.current.instanceColor) dropletMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // 2. Update Secondary Capillary Bounce Droplets on Table Surface (packed 0..activeBounces-1)
    let activeBounces = 0;
    for (let b = 0; b < maxBounces; b++) {
      const bd = bounces[b];
      if (!bd.active) continue;

      const bounceDt = Math.max(0, dt - bd.delay_s);
      bd.delay_s = 0;
      bd.life += bounceDt;
      if (bd.life >= bd.maxLife) {
        bd.active = false;
        continue;
      }

      const bounce = advanceSplatterBounce(bd, bounceDt, TABLE_SURFACE_Y);
      bd.x = bounce.x; bd.y = bounce.y; bd.z = bounce.z;
      bd.vx = bounce.vx; bd.vy = bounce.vy; bd.vz = bounce.vz;

      const lifeFrac = 1.0 - bd.life / bd.maxLife;
      const bScale = bd.size * lifeFrac;

      _pos.set(bd.x, bd.y, bd.z);
      _scale.set(bScale, bScale * 0.72, bScale);
      _quat.identity();
      _mat4.compose(_pos, _quat, _scale);

      if (bounceMeshRef.current) {
        bounceMeshRef.current.setMatrixAt(activeBounces, _mat4);
        _color.setRGB(bd.r, bd.g, bd.b);
        bounceMeshRef.current.setColorAt(activeBounces, _color);
      }
      activeBounces++;
    }

    if (bounceMeshRef.current) {
      bounceMeshRef.current.count = activeBounces;
      bounceMeshRef.current.visible = activeBounces > 0;
      if (activeBounces > 0) {
        bounceMeshRef.current.instanceMatrix.needsUpdate = true;
        if (bounceMeshRef.current.instanceColor) bounceMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    hasLiveParticlesRef.current = activeProjectileCount > 0 || activeBounces > 0 || queuedVolleysRef.current.length > 0;
  });

  return (
    <group name="acid_splatter_system">
      {/* 1. Airborne Teardrop Liquid Splatter Droplets */}
      <instancedMesh
        ref={dropletMeshRef}
        args={[undefined, undefined, maxDroplets]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={5}
        visible={false}
      >
        <sphereGeometry args={[0.72, 8, 6]} />
        <meshPhysicalMaterial
          roughness={0.05}
          metalness={0.02}
          clearcoat={1.0}
          clearcoatRoughness={0.03}
          specularIntensity={1.0}
          transparent
          opacity={0.86}
          depthWrite={false}
        />
      </instancedMesh>

      {/* 2. Fine Spray Wake Beads along Parabolic Arc */}
      <instancedMesh
        ref={trailMeshRef}
        args={[undefined, undefined, maxTrails]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={4}
        visible={false}
      >
        <sphereGeometry args={[0.58, 6, 5]} />
        <meshBasicMaterial
          transparent
          opacity={0.44}
          depthWrite={false}
        />
      </instancedMesh>

      {/* 3. Secondary Capillary Bounce Droplets on Workbench */}
      <instancedMesh
        ref={bounceMeshRef}
        args={[undefined, undefined, maxBounces]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={5}
        visible={false}
      >
        <sphereGeometry args={[0.72, 6, 5]} />
        <meshStandardMaterial
          roughness={0.08}
          metalness={0.08}
          transparent
          opacity={0.82}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
});

export default AcidSplatter;
