import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createParticleTexture } from '../components/3d/fx/ParticleTexture';
import { useRescue3DStore } from './useRescue3DStore';
import type { RescueToolId } from './rescue3dTypes';

const PARTICLE_COUNT = 56;

const STREAM_PALETTE: Record<
  RescueToolId,
  { rgb: [number, number, number]; gravity: number; speed: number; spread: number; size: number }
> = {
  co2: { rgb: [0.94, 0.98, 1.0], gravity: 0.4, speed: 8.6, spread: 0.42, size: 0.11 },
  blanket: { rgb: [0.95, 0.85, 0.76], gravity: 1.5, speed: 2.2, spread: 0.6, size: 0.04 },
  sand: { rgb: [0.92, 0.8, 0.48], gravity: 8.8, speed: 4.8, spread: 0.28, size: 0.075 },
  spill_kit: { rgb: [0.97, 0.99, 1.0], gravity: 6.8, speed: 4.3, spread: 0.34, size: 0.085 },
  sulfur: { rgb: [0.98, 0.84, 0.14], gravity: 6.2, speed: 3.9, spread: 0.3, size: 0.075 },
  water_bucket: { rgb: [0.55, 0.86, 0.98], gravity: 9.2, speed: 5.4, spread: 0.26, size: 0.09 },
};

/**
 * Renders crisp 3D particle discharge streams from the First-Person tool muzzle:
 * - Pressurized white CO2 snow cone (`co2`),
 * - Ballistic dry SiO2 sand arc (`sand`),
 * - White NaHCO3 neutralizer powder (`spill_kit`),
 * - Bright yellow S8 sulfur powder (`sulfur`),
 * - Splashing water arc (`water_bucket`).
 */
export const RescueToolStreamFX: React.FC = () => {
  const { camera, size, gl, scene } = useThree();
  const pointsRef = useRef<THREE.Points>(null);

  const texture = useMemo(createParticleTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);

  const uniforms = useMemo(
    () => ({
      uSprite: { value: texture },
      uScale: { value: 300 },
      uColor: { value: new THREE.Vector3(0.94, 0.98, 1.0) },
    }),
    [texture]
  );

  const scratch = useMemo(
    () => ({
      fwd: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      muzzle: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    }),
    []
  );

  const { positions, velocities, lifetimes, maxLifetimes, sizes, alpha, particleSize } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);
    const life = new Float32Array(PARTICLE_COUNT);
    const maxLife = new Float32Array(PARTICLE_COUNT);
    const sz = new Float32Array(PARTICLE_COUNT);
    const a = new Float32Array(PARTICLE_COUNT);
    const pSz = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      life[i] = 1.0;
      maxLife[i] = 0.38 + Math.random() * 0.28;
      sz[i] = 0.07 + Math.random() * 0.08;
      pos[i * 3 + 1] = -100;
    }

    return {
      positions: pos,
      velocities: vel,
      lifetimes: life,
      maxLifetimes: maxLife,
      sizes: sz,
      alpha: a,
      particleSize: pSz,
    };
  }, []);

  useFrame((_, rawDelta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const state = useRescue3DStore.getState();
    const tool = state.carriedTool;
    const emitting =
      state.phase === 'playing' &&
      state.isUsingTool &&
      Boolean(tool) &&
      tool !== 'blanket';

    const cfg = STREAM_PALETTE[tool ?? 'co2'];
    uniforms.uColor.value.set(cfg.rgb[0], cfg.rgb[1], cfg.rgb[2]);
    uniforms.uScale.value = (size.height * gl.getPixelRatio() * camera.projectionMatrix.elements[5]) / 2;

    const { fwd, right, up, muzzle, vel } = scratch;
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    muzzle
      .copy(camera.position)
      .addScaledVector(fwd, 0.62)
      .addScaledVector(right, tool === 'co2' ? -0.18 : 0.18)
      .addScaledVector(up, -0.16);

    if (emitting) {
      const nozzleObj = scene.getObjectByName('rescue-muzzle');
      if (nozzleObj) {
        nozzleObj.updateWorldMatrix(true, false);
        nozzleObj.getWorldPosition(muzzle);
      }
    }

    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      lifetimes[i] += dt;
      const prog = Math.min(1, lifetimes[i] / maxLifetimes[i]);
      alpha[i] = (1 - prog) * (tool === 'co2' ? 0.52 : 0.72);
      particleSize[i] = sizes[i] * (cfg.size / 0.09) * (1 + prog * (tool === 'co2' ? 1.8 : 0.8));

      if (lifetimes[i] >= maxLifetimes[i]) {
        if (emitting) {
          lifetimes[i] = 0;
          positions[i * 3] = muzzle.x + (Math.random() - 0.5) * 0.035;
          positions[i * 3 + 1] = muzzle.y + (Math.random() - 0.5) * 0.035;
          positions[i * 3 + 2] = muzzle.z + (Math.random() - 0.5) * 0.035;

          const sx = (Math.random() - 0.5) * cfg.spread;
          const sy = (Math.random() - 0.5) * cfg.spread * 0.8;
          const spd = cfg.speed * (0.82 + Math.random() * 0.36);
          vel
            .copy(fwd)
            .multiplyScalar(spd)
            .addScaledVector(right, sx * spd * 0.35)
            .addScaledVector(up, sy * spd * 0.35 + (tool === 'co2' ? 0 : 0.65));

          velocities[i * 3] = vel.x;
          velocities[i * 3 + 1] = vel.y;
          velocities[i * 3 + 2] = vel.z;
        } else {
          positions[i * 3 + 1] = -100;
        }
      } else if (positions[i * 3 + 1] > -50) {
        velocities[i * 3 + 1] -= cfg.gravity * dt;
        positions[i * 3] += velocities[i * 3] * dt;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      }
    }

    posAttr.needsUpdate = true;
    (geo.attributes.aOpacity as THREE.BufferAttribute).needsUpdate = true;
    (geo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points name="rescue-tool-stream" ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={PARTICLE_COUNT} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aOpacity" args={[alpha, 1]} />
        <bufferAttribute attach="attributes-aSize" args={[particleSize, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`
          attribute float aOpacity;
          attribute float aSize;
          uniform float uScale;
          varying float vOpacity;
          void main() {
            vOpacity = aOpacity;
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * p;
            gl_PointSize = clamp(aSize * uScale / max(0.1, -p.z), 1.0, 52.0);
          }
        `}
        fragmentShader={`
          uniform sampler2D uSprite;
          uniform vec3 uColor;
          varying float vOpacity;
          void main() {
            float a = texture2D(uSprite, gl_PointCoord).a * vOpacity;
            if (a < 0.005) discard;
            gl_FragColor = vec4(uColor, a);
          }
        `}
      />
    </points>
  );
};
