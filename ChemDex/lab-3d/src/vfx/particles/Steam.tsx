import { simulationFrameDt } from '../../core/clock';
import { particleOpacityShader } from './particleOpacity';
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ParticlePool, ParticleState } from './ParticlePool';
import { useQualityStore, QUALITY_CONFIGS } from '../quality';
import { getSoftParticleTexture } from '../textures';
import { useAppStore } from '../../store/useAppStore';
import { waterVisualState } from '../waterVisualState';
import { NOOP_RAYCAST } from '../../utils/raycast';

export interface SteamProps {
  vesselId: string;
  origin?: [number, number, number];
  surfaceY?: number;
  radius?: number;
  temperature_c?: number;
  active?: boolean;
  /** A metered non-vessel source, such as an uncontained puddle. */
  sourceState?: ReturnType<typeof waterVisualState>;
}

export const Steam = React.memo(function Steam({
  vesselId,
  origin,
  surfaceY = 0.5,
  radius = 0.45,
  temperature_c,
  active = true,
  sourceState,
}: SteamProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const effectiveTier = useQualityStore((state) => state.effectiveTier);
  const multiplier = QUALITY_CONFIGS[effectiveTier].particleMultiplier;

  const maxCount = useMemo(() => {
    const isHighOrUltra = effectiveTier === 'high' || effectiveTier === 'ultra';
    const base = isHighOrUltra ? 90 : effectiveTier === 'medium' ? 45 : 18;
    return Math.max(12, Math.floor(base * multiplier));
  }, [effectiveTier, multiplier]);

  const pool = useMemo(() => new ParticlePool(maxCount), [maxCount]);
  const steamTexture = useMemo(() => getSoftParticleTexture(128), []);
  const spawnTimer = useRef(0);

  useEffect(() => {
    if (meshRef.current) {
      pool.init(meshRef.current);
    }
    return () => {
      if (meshRef.current) pool.clear(meshRef.current);
    };
  }, [pool]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const simulation = useAppStore.getState();
    const dt = simulationFrameDt(delta, simulation);

    const vessel = simulation.vessels[vesselId];
    if (!sourceState && (!vessel || vessel.isShattered || (vessel.volume_ml ?? 0) <= 0.5)) {
      pool.clear(meshRef.current);
      return;
    }

    const water = sourceState ?? waterVisualState(vessel);
    const isBoiling = water.isBoiling;

    // Only finite water vapor that can condense in the surrounding air is visible.
    const steamIntensity = water.visibility;

    if (active && steamIntensity > 0.01) {
      const rate = water.mistRate * multiplier;
      spawnTimer.current += dt * rate;

      while (spawnTimer.current >= 1.0 && pool.liveCount < maxCount) {
        spawnTimer.current -= 1.0;

        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random() * 0.9 + 0.1) * radius * 0.88;
        const px = (origin ? origin[0] : 0) + Math.cos(angle) * r;
        const py = (origin ? origin[1] : surfaceY) + (Math.random() - 0.5) * 0.015;
        const pz = (origin ? origin[2] : 0) + Math.sin(angle) * r;

        // Keep the plume continuous when lower tiers emit fewer sprites.
        const baseSize = (0.11 + Math.random() * 0.055) / Math.sqrt(Math.max(0.4, multiplier));
        const verticalLift = 0.45 + (isBoiling ? 0.6 : 0.25) * Math.min(2.0, steamIntensity);
        const outwardSpeed = 0.03 + Math.random() * 0.03;
        const vx = Math.cos(angle) * outwardSpeed + (Math.random() - 0.5) * 0.02;
        const vz = Math.sin(angle) * outwardSpeed + (Math.random() - 0.5) * 0.02;

        pool.spawn({
          age: spawnTimer.current / rate - dt,
          x: px,
          y: py,
          z: pz,
          vx,
          vy: verticalLift + (Math.random() - 0.5) * 0.1,
          vz,
          baseSize,
          size: baseSize,
          life: 1.3 + Math.random() * 0.7,
          r: 0.96,
          g: 0.98,
          b: 1.0,
          alpha: 0,
          baseAlpha: 0.22 * steamIntensity,
          seed: Math.random() * 20.0,
        });
      }
      spawnTimer.current %= 1;
    }

    pool.update(
      dt,
      (p: ParticleState, dt) => {
        const blend = -Math.expm1(-2.5 * dt);
        // Convective thermal upward acceleration
        p.vy += 0.25 * dt;
        // Atmospheric vapor curl turbulence
        p.vx = THREE.MathUtils.lerp(p.vx, Math.sin(p.y * 3.8 + p.seed) * 0.05, blend);
        p.vz = THREE.MathUtils.lerp(p.vz, Math.cos(p.y * 3.4 + p.seed) * 0.05, blend);

        // Keep the opacity of emitted mist independent of later source pulses.
        const progress = p.age / p.life;
        p.size = p.baseSize * (1.0 + progress * 2.4);
        p.alpha = (p.baseAlpha ?? 0) * Math.sin(progress * Math.PI) * (1 - 0.55 * progress);

        return true;
      },
      meshRef.current,
      state.camera
    );
  });

  return (
    <instancedMesh
      name={`water-vapor:${vesselId}`}
      ref={meshRef}
      args={[undefined, undefined, maxCount]}
      raycast={NOOP_RAYCAST}
      frustumCulled={false}
      renderOrder={6}
      visible={false}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial onBeforeCompile={particleOpacityShader}
        map={steamTexture}
        color="#f8fafc"
        transparent
        depthWrite={false}
        forceSinglePass
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
});
