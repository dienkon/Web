import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { vfxBus } from '../../vfx/bus';
import { getSoftParticleTexture, getSparkTexture } from '../../vfx/textures';
import { sampleBurnerReactionEnvelope } from '../../engine/burnerFlameReactions';
import { simulationFrameDt } from '../../core/clock';
import { useQualityStore, QUALITY_CONFIGS } from '../../vfx/quality';
import { ALCOHOL_FLAME } from '../../science/flameGeometry';
import { NOOP_RAYCAST } from '../../utils/raycast';

interface SparkItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

interface SmokeItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseSize: number;
  maxOpacity: number;
  r: number;
  g: number;
  b: number;
}

interface DropGrainItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

const MAX_SPARKS = 96;
const MAX_SMOKE = 72;
const MAX_DROPS = 28;

export const BurnerFlameEffects = React.memo(function BurnerFlameEffects({
  burnerId,
}: {
  burnerId: string;
}) {
  const effectiveTier = useQualityStore(s => s.effectiveTier);
  const multiplier = Math.max(0.35, QUALITY_CONFIGS[effectiveTier].particleMultiplier);

  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const dropMeshRef = useRef<THREE.InstancedMesh>(null);
  const flashSphereRef = useRef<THREE.Mesh>(null);

  const sparksRef = useRef<SparkItem[]>(
    Array.from({ length: MAX_SPARKS }, () => ({
      active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.5, size: 0.04, r: 1, g: 0.8, b: 0.3,
    }))
  );
  const smokeRef = useRef<SmokeItem[]>(
    Array.from({ length: MAX_SMOKE }, () => ({
      active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1.5, baseSize: 0.14, maxOpacity: 0.4, r: 1, g: 1, b: 1,
    }))
  );
  const dropsRef = useRef<DropGrainItem[]>(
    Array.from({ length: MAX_DROPS }, () => ({
      active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.45, size: 0.03, r: 1, g: 1, b: 1,
    }))
  );

  const sparkAccumRef = useRef(0);
  const smokeAccumRef = useRef(0);
  const snuffWispTimerRef = useRef(0);
  const flashPowerRef = useRef(0);
  const flashColorRef = useRef(new THREE.Color('#ffffff'));

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorScratch = useMemo(() => new THREE.Color(), []);
  const sparkTex = useMemo(() => getSparkTexture(), []);
  const smokeTex = useMemo(() => getSoftParticleTexture(128), []);

  const sparkGeom = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const sparkMat = useMemo(() => new THREE.MeshBasicMaterial({
    map: sparkTex,
    color: '#ffffff',
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  }), [sparkTex]);

  const smokeGeom = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const smokeMat = useMemo(() => new THREE.MeshBasicMaterial({
    map: smokeTex,
    color: '#ffffff',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  }), [smokeTex]);

  const dropGeom = useMemo(() => new THREE.IcosahedronGeometry(1, 0), []);
  const dropMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.35,
    metalness: 0.25,
    emissive: '#ffffff',
    emissiveIntensity: 0.25,
  }), []);

  const flashMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }), []);

  useEffect(() => () => {
    sparkGeom.dispose();
    sparkMat.dispose();
    smokeGeom.dispose();
    smokeMat.dispose();
    dropGeom.dispose();
    dropMat.dispose();
    flashMat.dispose();
  }, [sparkGeom, sparkMat, smokeGeom, smokeMat, dropGeom, dropMat, flashMat]);

  // Spawn helper functions (operate in burner-local space)
  const spawnSpark = (hex: string, speedScale = 1.0, yOrigin = ALCOHOL_FLAME.baseY + 0.24) => {
    const slot = sparksRef.current.find(p => !p.active);
    if (!slot) return;
    colorScratch.set(hex);
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.7 + Math.random() * 1.9) * speedScale;
    const elev = 0.45 + Math.random() * 0.55;
    slot.active = true;
    slot.x = (Math.random() - 0.5) * 0.14;
    slot.y = yOrigin + Math.random() * 0.28;
    slot.z = (Math.random() - 0.5) * 0.14;
    slot.vx = Math.cos(angle) * speed * (1 - elev * 0.55);
    slot.vy = speed * elev * 1.25;
    slot.vz = Math.sin(angle) * speed * (1 - elev * 0.55);
    slot.age = 0;
    slot.life = 0.35 + Math.random() * 0.48;
    slot.size = 0.04 + Math.random() * 0.05;
    slot.r = colorScratch.r;
    slot.g = colorScratch.g;
    slot.b = colorScratch.b;
  };

  const spawnSmoke = (hex: string, density = 0.5, yOrigin = ALCOHOL_FLAME.baseY + 0.55) => {
    const slot = smokeRef.current.find(p => !p.active);
    if (!slot) return;
    colorScratch.set(hex);
    slot.active = true;
    slot.x = (Math.random() - 0.5) * 0.18;
    slot.y = yOrigin + Math.random() * 0.18;
    slot.z = (Math.random() - 0.5) * 0.18;
    slot.vx = (Math.random() - 0.5) * 0.18;
    slot.vy = 0.58 + Math.random() * 0.55;
    slot.vz = (Math.random() - 0.5) * 0.18;
    slot.age = 0;
    slot.life = 1.3 + Math.random() * 1.3;
    slot.baseSize = 0.16 + Math.random() * 0.16 + density * 0.14;
    slot.maxOpacity = Math.min(0.85, 0.25 + density * 0.52);
    slot.r = colorScratch.r;
    slot.g = colorScratch.g;
    slot.b = colorScratch.b;
  };

  // Subscribe to burner VFX bus events
  useEffect(() => {
    const offIgnite = vfxBus.on('burner:ignite', (e) => {
      if (e.burnerId !== burnerId) return;
      snuffWispTimerRef.current = 0;
      flashPowerRef.current = 0.9;
      flashColorRef.current.set('#fde68a');
      const count = Math.round(14 * multiplier);
      for (let i = 0; i < count; i++) {
        spawnSpark(i % 2 === 0 ? '#fbbf24' : '#f97316', 0.85, ALCOHOL_FLAME.baseY + 0.04);
      }
    });

    const offSnuff = vfxBus.on('burner:snuff', (e) => {
      if (e.burnerId !== burnerId) return;
      snuffWispTimerRef.current = 1.5;
      for (let i = 0; i < 6; i++) {
        spawnSmoke('#e2e8f0', 0.35, ALCOHOL_FLAME.baseY + 0.18);
      }
    });

    const offDrop = vfxBus.on('burner:drop', (e) => {
      if (e.burnerId !== burnerId) return;
      colorScratch.set(e.color || '#f8fafc');
      const count = Math.min(MAX_DROPS, e.isSolid ? 20 : 14);
      for (let i = 0; i < count; i++) {
        const slot = dropsRef.current[i];
        if (!slot) break;
        slot.active = true;
        slot.x = (Math.random() - 0.5) * 0.22;
        slot.y = 1.95 + Math.random() * 0.55;
        slot.z = (Math.random() - 0.5) * 0.22;
        slot.vx = -slot.x * 1.1 + (Math.random() - 0.5) * 0.15;
        slot.vy = -(2.4 + Math.random() * 1.1);
        slot.vz = -slot.z * 1.1 + (Math.random() - 0.5) * 0.15;
        slot.age = -(i * 0.015);
        slot.life = 0.48 + Math.random() * 0.18;
        slot.size = e.isSolid ? (0.022 + Math.random() * 0.018) : (0.018 + Math.random() * 0.012);
        slot.r = colorScratch.r;
        slot.g = colorScratch.g;
        slot.b = colorScratch.b;
      }
    });

    const offReaction = vfxBus.on('burner:reaction', (e) => {
      if (e.burnerId !== burnerId) return;
      if (e.flashIntensity > 0.1) {
        flashPowerRef.current = Math.max(flashPowerRef.current, Math.min(2.6, e.flashIntensity * 0.65));
        flashColorRef.current.set(e.primaryColor || '#ffffff');
      }
      const burstSparks = Math.min(48, Math.round(e.sparkCount * 0.65 * multiplier));
      for (let i = 0; i < burstSparks; i++) {
        spawnSpark(e.sparkColor || e.primaryColor, e.flareBoost > 1.8 ? 1.45 : 1.05);
      }
      if (e.smokeDensity > 0.15) {
        const burstSmoke = Math.min(18, Math.round(6 + e.smokeDensity * 10 * multiplier));
        for (let i = 0; i < burstSmoke; i++) {
          spawnSmoke(e.smokeColor || '#f8fafc', e.smokeDensity);
        }
      }
    });

    return () => {
      offIgnite();
      offSnuff();
      offDrop();
      offReaction();
    };
  }, [burnerId, multiplier]);

  useFrame((frame, delta) => {
    const live = useAppStore.getState();
    const burner = live.burners[burnerId];
    const dt = simulationFrameDt(delta, live);
    if (!Number.isFinite(dt) || dt <= 0) return;

    const reaction = burner?.activeReaction;
    const env = sampleBurnerReactionEnvelope(reaction);

    // Continuous emission from active flame reaction
    if (burner?.isOn && reaction && env > 0.02) {
      if (reaction.sparkRate > 0) {
        sparkAccumRef.current += dt * reaction.sparkRate * env * multiplier;
        while (sparkAccumRef.current >= 1) {
          sparkAccumRef.current -= 1;
          spawnSpark(
            reaction.sparkColor || reaction.primaryColor,
            reaction.kind === 'combustion_sparks' ? 1.35 : 0.95,
            ALCOHOL_FLAME.baseY + 0.18 + Math.random() * 0.35
          );
        }
      }
      if (reaction.smokeDensity > 0.05) {
        const rate = (5 + reaction.smokeDensity * 16) * env * multiplier;
        smokeAccumRef.current += dt * rate;
        while (smokeAccumRef.current >= 1) {
          smokeAccumRef.current -= 1;
          spawnSmoke(reaction.smokeColor || '#f8fafc', reaction.smokeDensity, ALCOHOL_FLAME.baseY + 0.55);
        }
      }
    }

    // Post-snuff gentle white alcohol vapor curl
    if (snuffWispTimerRef.current > 0) {
      snuffWispTimerRef.current = Math.max(0, snuffWispTimerRef.current - dt);
      smokeAccumRef.current += dt * 7 * multiplier;
      while (smokeAccumRef.current >= 1) {
        smokeAccumRef.current -= 1;
        spawnSmoke('#e2e8f0', 0.25, ALCOHOL_FLAME.baseY + 0.15);
      }
    }

    // Update Sparks InstancedMesh
    if (sparkMeshRef.current) {
      let activeCount = 0;
      const mesh = sparkMeshRef.current;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const p = sparksRef.current[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          continue;
        }
        p.vy -= 4.2 * dt; // Gravity arc
        p.vx *= 1 - Math.min(0.4, dt * 1.1);
        p.vz *= 1 - Math.min(0.4, dt * 1.1);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.03) {
          p.y = 0.03;
          p.vy = Math.abs(p.vy) * 0.35;
          p.vx *= 0.65;
          p.vz *= 0.65;
        }
        const lifeFrac = 1 - p.age / p.life;
        const speedLen = Math.min(2.6, 0.7 + Math.hypot(p.vx, p.vy, p.vz) * 0.45);
        dummy.position.set(p.x, p.y, p.z);
        dummy.quaternion.copy(frame.camera.quaternion);
        dummy.scale.set(p.size * lifeFrac * speedLen * 1.8, p.size * lifeFrac * 0.75, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(activeCount, dummy.matrix);
        colorScratch.setRGB(
          p.r * (0.6 + lifeFrac * 1.4),
          p.g * (0.6 + lifeFrac * 1.4),
          p.b * (0.6 + lifeFrac * 1.4)
        );
        mesh.setColorAt(activeCount, colorScratch);
        activeCount++;
      }
      mesh.count = activeCount;
      mesh.visible = activeCount > 0;
      if (activeCount > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }

    // Update Smoke / Vapor InstancedMesh
    if (smokeMeshRef.current) {
      let activeCount = 0;
      const mesh = smokeMeshRef.current;
      for (let i = 0; i < MAX_SMOKE; i++) {
        const p = smokeRef.current[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          continue;
        }
        const frac = p.age / p.life;
        // Buoyant curling rise
        const swirl = Math.sin(p.age * 3.4 + i) * 0.16;
        p.x += (p.vx + swirl) * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(p.age * 2.9 + i) * 0.16) * dt;
        p.vy *= 1 - Math.min(0.2, dt * 0.35);

        const alphaEnv = Math.sin(frac * Math.PI) * p.maxOpacity;
        const scale = p.baseSize * (0.85 + frac * 2.4) * Math.max(0.15, alphaEnv * 1.6);
        dummy.position.set(p.x, p.y, p.z);
        dummy.quaternion.copy(frame.camera.quaternion);
        dummy.scale.set(scale, scale, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(activeCount, dummy.matrix);
        const shade = Math.max(0.12, Math.min(1, 0.45 + alphaEnv * 0.7));
        colorScratch.setRGB(p.r * shade, p.g * shade, p.b * shade);
        mesh.setColorAt(activeCount, colorScratch);
        activeCount++;
      }
      mesh.count = activeCount;
      mesh.visible = activeCount > 0;
      if (activeCount > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }

    // Update Falling Reagent Drop Stream
    if (dropMeshRef.current) {
      let activeCount = 0;
      const mesh = dropMeshRef.current;
      for (let i = 0; i < MAX_DROPS; i++) {
        const p = dropsRef.current[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age < 0) continue;
        if (p.age >= p.life || p.y <= ALCOHOL_FLAME.baseY + 0.04) {
          p.active = false;
          continue;
        }
        p.vy -= 5.8 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.age * 6, p.age * 4, 0);
        const s = p.size * Math.max(0.2, 1 - (p.age / p.life) * 0.55);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(activeCount, dummy.matrix);
        colorScratch.setRGB(p.r, p.g, p.b);
        mesh.setColorAt(activeCount, colorScratch);
        activeCount++;
      }
      mesh.count = activeCount;
      mesh.visible = activeCount > 0;
      if (activeCount > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }

    // Update Radiant Flash Core Sphere
    if (flashSphereRef.current) {
      const sustainedFlash = burner?.isOn && reaction && reaction.flashIntensity >= 2.2
        ? env * 0.42 * (0.85 + Math.sin(performance.now() * 0.03) * 0.15)
        : 0;
      flashPowerRef.current = Math.max(0, flashPowerRef.current - dt * 4.2);
      const totalFlash = Math.max(flashPowerRef.current * 0.72, sustainedFlash);
      flashSphereRef.current.visible = totalFlash > 0.02;
      if (totalFlash > 0.02) {
        const s = 0.24 + totalFlash * 0.26;
        flashSphereRef.current.scale.setScalar(s);
        flashMat.color.copy(flashColorRef.current);
        flashMat.opacity = Math.min(0.68, totalFlash * 0.42);
      }
    }
  });

  return (
    <group name={`burner-flame-effects:${burnerId}`}>
      <instancedMesh
        ref={sparkMeshRef}
        args={[sparkGeom, sparkMat, MAX_SPARKS]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        visible={false}
        renderOrder={9}
      />
      <instancedMesh
        ref={smokeMeshRef}
        args={[smokeGeom, smokeMat, MAX_SMOKE]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        visible={false}
        renderOrder={7}
      />
      <instancedMesh
        ref={dropMeshRef}
        args={[dropGeom, dropMat, MAX_DROPS]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        visible={false}
        renderOrder={8}
      />
      <mesh
        ref={flashSphereRef}
        position={[0, ALCOHOL_FLAME.baseY + 0.36, 0]}
        material={flashMat}
        raycast={NOOP_RAYCAST}
        visible={false}
        renderOrder={10}
      >
        <sphereGeometry args={[0.45, 16, 16]} />
      </mesh>
    </group>
  );
});
