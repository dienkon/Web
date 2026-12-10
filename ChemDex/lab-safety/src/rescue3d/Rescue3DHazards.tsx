import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { AlcoholLampAsset, SnufferCapAsset } from '../components/3d/assets/CombustionAssets';
import { BeakerAsset, ReagentBottleAsset } from '../components/3d/assets/LabwareAssets';
import { WarningConeAsset } from '../components/3d/assets/ScenePropAssets';
import { AssetLabel, Pipe, Ring, Solid } from '../components/3d/assets/AssetPrimitives';
import { createParticleTexture } from '../components/3d/fx/ParticleTexture';
import type { RescueHazardRuntime } from './rescue3dTypes';
import { useRescue3DStore } from './useRescue3DStore';

const FLAME_TONGUES = 9;

/**
 * Mode 1 shader-grade procedural GLSL billboarded fire + soft particle smoke & sparks.
 * Distinct spectral profiles:
 * - Ethanol (Class B): blue alcohol base -> luminous orange-amber tips + overturned AlcoholLampAsset & cracked BeakerAsset
 * - Sodium (Class D): intense 589 nm D-line golden-white core + molten Na globules in porcelain dish + flying metallic sparks
 */
function ShaderFireHazard({
  isSodium,
  intensity,
  flaring,
}: {
  isSodium: boolean;
  intensity: number;
  flaring: boolean;
}) {
  const flamesRef = useRef<THREE.InstancedMesh>(null);
  const smokeRef = useRef<THREE.Points>(null);
  const sparksRef = useRef<THREE.Points>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const spriteTex = useMemo(createParticleTexture, []);
  useEffect(() => () => spriteTex.dispose(), [spriteTex]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBaseColor: {
        value: isSodium ? new THREE.Color('#f59e0b') : new THREE.Color('#0284c7'),
      },
      uMidColor: {
        value: isSodium ? new THREE.Color('#facc15') : new THREE.Color('#f97316'),
      },
      uCoreColor: {
        value: isSodium ? new THREE.Color('#fefce8') : new THREE.Color('#fde68a'),
      },
    }),
    [isSodium]
  );

  const smokePositions = useMemo(() => new Float32Array(22 * 3), []);
  const sparkPositions = useMemo(() => new Float32Array(18 * 3), []);

  const dishProfile = useMemo(
    () =>
      [
        [0, 0],
        [0.13, 0],
        [0.175, 0.045],
        [0.182, 0.062],
        [0.17, 0.062],
        [0.125, 0.012],
        [0, 0.012],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
    []
  );

  useFrame(({ clock, camera }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    uniforms.uTime.value += dt * (flaring ? 1.7 : 1.0);

    const scaleMult = Math.max(0.15, intensity) * (flaring ? 1.75 : 1.0);

    if (flamesRef.current) {
      for (let i = 0; i < FLAME_TONGUES; i++) {
        const ring = i === 0 ? 0 : i < 5 ? 0.09 : 0.17;
        const angle = (i / 4) * Math.PI * 2 + t * 0.35;
        const pulse = 0.86 + Math.sin(t * 10.5 + i * 1.7) * 0.14;
        const h = (i === 0 ? 0.72 : i < 5 ? 0.56 : 0.4) * scaleMult * pulse;
        const w = (i === 0 ? 0.36 : 0.28) * scaleMult;
        dummy.position.set(
          Math.cos(angle) * ring * scaleMult,
          0.02 + h * 0.46,
          Math.sin(angle) * ring * scaleMult
        );
        dummy.quaternion.copy(camera.quaternion);
        dummy.scale.set(w, h, 1);
        dummy.updateMatrix();
        flamesRef.current.setMatrixAt(i, dummy.matrix);
      }
      flamesRef.current.count = FLAME_TONGUES;
      flamesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (smokeRef.current) {
      for (let i = 0; i < 22; i++) {
        const rise = (t * 0.58 + i / 22) % 1;
        smokePositions[i * 3] = Math.sin(i * 2.3 + t * 1.2) * rise * 0.34;
        smokePositions[i * 3 + 1] = 0.28 + rise * 1.45 * scaleMult;
        smokePositions[i * 3 + 2] = Math.cos(i * 1.9 + t * 0.9) * rise * 0.34;
      }
      (smokeRef.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (smokeRef.current.material as THREE.PointsMaterial).opacity =
        (isSodium ? 0.42 : 0.3) * Math.min(1, scaleMult);
    }

    if (sparksRef.current && (isSodium || flaring)) {
      for (let i = 0; i < 18; i++) {
        const life = (t * (isSodium ? 2.1 : 1.6) + i * 0.19) % 1;
        const ang = i * 2.39996 + t * 1.5;
        const rad = (0.04 + (i % 5) * 0.065) * (0.4 + life * (flaring ? 2.3 : 1.5));
        sparkPositions[i * 3] = Math.cos(ang) * rad;
        sparkPositions[i * 3 + 1] = 0.05 + Math.sin(life * Math.PI) * (isSodium ? 0.68 : 0.5) * scaleMult;
        sparkPositions[i * 3 + 2] = Math.sin(ang) * rad;
      }
      (sparksRef.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    if (lightRef.current) {
      lightRef.current.intensity =
        (flaring ? 4.8 : 2.35) * Math.max(0.2, intensity) + Math.sin(t * 23) * 0.35;
    }
  });

  return (
    <group>
      {/* Realistic Mode 1 Apparatus Source */}
      {isSodium ? (
        <group>
          {/* Glazed porcelain evaporating dish + silvery molten Na globules */}
          <mesh castShadow receiveShadow>
            <latheGeometry args={[dishProfile, 36]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.25} metalness={0.05} side={THREE.DoubleSide} />
          </mesh>
          {[
            [0, 0.024, 0, 0.032],
            [0.045, 0.02, 0.025, 0.021],
            [-0.04, 0.02, -0.02, 0.018],
          ].map(([x, y, z, r], idx) => (
            <mesh key={idx} position={[x, y, z]} scale={[1.15, 0.72, 1.15]}>
              <sphereGeometry args={[r, 16, 12]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#f59e0b"
                emissiveIntensity={1.4}
                metalness={0.75}
                roughness={0.18}
              />
            </mesh>
          ))}
          <group position={[-0.28, 0, -0.14]} scale={0.85}>
            <ReagentBottleAsset amber color="#cbd5e1" />
          </group>
        </group>
      ) : (
        <group>
          {/* Overturned Mode 1 AlcoholLampAsset + SnufferCap + cracked BeakerAsset */}
          <group position={[-0.22, 0.085, 0.06]} rotation={[0.25, 0.4, Math.PI / 2.15]}>
            <AlcoholLampAsset lit={false} covered={false} />
          </group>
          <group position={[0.24, 0.002, 0.16]}>
            <SnufferCapAsset />
          </group>
          <group position={[0.22, 0.002, -0.16]} scale={0.86}>
            <BeakerAsset color="#bae6fd" fill={0.22} cracked />
          </group>
          {/* Spreading translucent burning ethanol film */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
            <circleGeometry args={[flaring ? 0.52 : 0.34, 32]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.55}
              roughness={0.05}
              transparent
              opacity={0.48}
            />
          </mesh>
        </group>
      )}

      {/* Multi-tongue GLSL Procedural Flame Billboards */}
      <instancedMesh ref={flamesRef} args={[undefined, undefined, FLAME_TONGUES]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              vec4 p = vec4(position, 1.0);
              #ifdef USE_INSTANCING
                p = instanceMatrix * p;
              #endif
              gl_Position = projectionMatrix * modelViewMatrix * p;
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform vec3 uBaseColor;
            uniform vec3 uMidColor;
            uniform vec3 uCoreColor;
            varying vec2 vUv;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }
            float noise(vec2 p) {
              vec2 i = floor(p), f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }
            void main() {
              float n = noise(vec2(vUv.x * 6.0, vUv.y * 7.5 - uTime * 4.4));
              float width = 0.43 * (1.0 - pow(vUv.y, 0.72));
              float sway = sin(uTime * 5.4 + vUv.y * 9.5) * 0.065 * vUv.y;
              float edge = abs(vUv.x - 0.5 + sway + (n - 0.5) * 0.09);
              float shape = 1.0 - smoothstep(width - 0.05, width + 0.055, edge);
              float alpha = shape * (1.0 - smoothstep(0.68, 1.0, vUv.y + n * 0.16)) * smoothstep(0.0, 0.08, vUv.y) * 0.88;
              if (alpha < 0.015) discard;
              float core = clamp(1.0 - edge / max(width, 0.01), 0.0, 1.0) * (1.0 - vUv.y * 0.85);
              vec3 outer = mix(uMidColor, uBaseColor, smoothstep(0.35, 0.0, vUv.y));
              vec3 color = mix(outer, uCoreColor, pow(core, 0.75));
              gl_FragColor = vec4(color, alpha);
            }
          `}
        />
      </instancedMesh>

      {/* Soft Rising Smoke Plume (Na2O2 white oxide smoke for Na, dark grey soot for Ethanol) */}
      <points ref={smokeRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[smokePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={spriteTex}
          size={0.34}
          color={isSodium ? '#f1f5f9' : '#64748b'}
          opacity={0.32}
          transparent
          depthWrite={false}
        />
      </points>

      {/* Incandescent Sparks for Class-D Sodium Fire or Flare-up */}
      {(isSodium || flaring) && (
        <points ref={sparksRef} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[sparkPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            map={spriteTex}
            size={0.09}
            color="#fef08a"
            opacity={0.92}
            transparent
            depthWrite={false}
          />
        </points>
      )}

      <pointLight
        ref={lightRef}
        position={[0, 0.48, 0]}
        color={isSodium ? '#fde047' : '#fb923c'}
        intensity={2.35}
        distance={5.5}
      />
    </group>
  );
}

/** Realistic Mode 1 Concentrated H2SO4 Spill with overturned Amber Bottle, Acid Mist & Effervescent NaHCO3 Foam. */
function RealisticAcidSpill({
  progress,
  flaring,
}: {
  progress: number;
  flaring: boolean;
}) {
  const mistRef = useRef<THREE.Points>(null);
  const spriteTex = useMemo(createParticleTexture, []);
  useEffect(() => () => spriteTex.dispose(), [spriteTex]);

  const mistCount = 26;
  const mistPositions = useMemo(
    () =>
      Float32Array.from({ length: mistCount * 3 }, (_, i) =>
        i % 3 === 1 ? Math.random() * 0.45 : (Math.random() - 0.5) * 0.62
      ),
    []
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!mistRef.current) return;
    const attr = mistRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const speed = flaring ? 0.85 : 0.34;
    for (let i = 0; i < mistCount; i++) {
      const nextY = attr.getY(i) + dt * speed;
      attr.setY(i, nextY > (flaring ? 0.85 : 0.52) ? 0.02 : nextY);
    }
    attr.needsUpdate = true;
  });

  const puddleRadius = flaring ? 0.52 : 0.38;

  return (
    <group>
      {/* Overturned Mode 1 Amber ReagentBottleAsset (H2SO4 98%) */}
      <group position={[-0.28, 0.068, -0.12]} rotation={[0.2, 0.45, Math.PI / 2.04]}>
        <ReagentBottleAsset amber color="#d97706" cap={false} />
      </group>

      {/* Multi-lobe glossy oily concentrated H2SO4 puddle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[puddleRadius, 32]} />
        <meshStandardMaterial
          color={progress > 0.6 ? '#cbd5e1' : '#d97706'}
          emissive={flaring ? '#ea580c' : '#92400e'}
          emissiveIntensity={flaring ? 0.65 : 0.18 * (1 - progress)}
          roughness={0.06}
          metalness={0.12}
          transparent
          opacity={0.82}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0.4]} position={[0.2, 0.0045, 0.14]}>
        <circleGeometry args={[0.21, 24]} />
        <meshStandardMaterial color="#b45309" roughness={0.06} transparent opacity={0.75 * (1 - progress * 0.5)} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, -0.6]} position={[-0.18, 0.0045, 0.16]}>
        <circleGeometry args={[0.18, 24]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.06} transparent opacity={0.72 * (1 - progress * 0.5)} />
      </mesh>

      {/* Progressive Effervescent White NaHCO3 Neutralization Foam (CO2 bubbling) */}
      {progress > 0.02 && (
        <group scale={[0.35 + progress * 0.72, 1, 0.35 + progress * 0.72]} position={[0, 0.008, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.06, 0.38, 32]} />
            <meshStandardMaterial color="#ffffff" roughness={0.92} transparent opacity={0.88} />
          </mesh>
          {[
            [0.08, 0.018, 0.06, 0.032],
            [-0.11, 0.02, -0.08, 0.038],
            [0.14, 0.016, -0.09, 0.028],
            [-0.06, 0.022, 0.12, 0.034],
            [0, 0.024, 0, 0.042],
          ].map(([x, y, z, r], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <sphereGeometry args={[r, 12, 10]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
          ))}
        </group>
      )}

      {/* Rising Corrosive Acid Mist Sprites */}
      <points ref={mistRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[mistPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={spriteTex}
          size={0.16}
          color={flaring ? '#fde047' : '#fef3c7'}
          transparent
          opacity={0.42 * (1 - progress * 0.8)}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

/** Broken Borosilicate Mercury Thermometer + Mirror-Silver Hg Droplets -> HgS Sulfide Crust. */
function RealisticMercurySpill({
  progress,
  solved,
}: {
  progress: number;
  solved: boolean;
}) {
  const droplets = useMemo(
    () => [
      { x: 0.0, z: 0.0, r: 0.052 },
      { x: 0.16, z: 0.11, r: 0.038 },
      { x: -0.18, z: 0.09, r: 0.042 },
      { x: 0.11, z: -0.15, r: 0.034 },
      { x: -0.13, z: -0.14, r: 0.036 },
      { x: 0.25, z: -0.03, r: 0.028 },
      { x: -0.24, z: -0.04, r: 0.03 },
      { x: 0.05, z: 0.2, r: 0.026 },
    ],
    []
  );

  const reacted = solved || progress > 0.85;

  return (
    <group>
      {/* Broken glass thermometer capillary halves + scale backing */}
      <group position={[-0.22, 0.014, 0.16]} rotation={[0, 0.48, 0]}>
        <Pipe points={[[-0.14, 0, 0], [0.06, 0, 0]]} radius={0.008} color="#dbeafe" metal={0.1} />
        <Solid size={[0.18, 0.003, 0.014]} at={[-0.04, 0, 0]} color="#f8fafc" />
        <Ring radius={0.011} at={[-0.145, 0, 0]} tube={0.003} color="#94a3b8" />
      </group>
      <group position={[0.19, 0.012, 0.2]} rotation={[0, -0.62, 0]}>
        <Pipe points={[[-0.08, 0, 0], [0.09, 0, 0]]} radius={0.0075} color="#dbeafe" metal={0.1} />
      </group>

      {/* High-surface-tension oblate liquid Hg beads -> matte dark HgS granules */}
      {droplets.map((d, idx) => {
        const covered = solved || progress > idx / droplets.length;
        return (
          <mesh key={idx} position={[d.x, d.r * 0.52, d.z]} scale={[1.22, 0.62, 1.22]} castShadow>
            <sphereGeometry args={[d.r, 20, 14]} />
            {covered ? (
              <meshStandardMaterial color="#451a03" roughness={0.94} metalness={0.06} />
            ) : (
              <meshStandardMaterial color="#f1f5f9" roughness={0.03} metalness={0.98} />
            )}
          </mesh>
        );
      })}

      {/* Yellow S8 Sulfur powder blanket */}
      {(progress > 0.05 || solved) && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.004, 0]}
          scale={[0.35 + (solved ? 0.65 : progress * 0.65), 0.35 + (solved ? 0.65 : progress * 0.65), 1]}
        >
          <circleGeometry args={[0.38, 28]} />
          <meshStandardMaterial
            color={reacted ? '#eab308' : '#fde047'}
            roughness={0.96}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}
    </group>
  );
}

/** Billowing Yellow-Green Cl2 Toxic Gas Cloud inside Mode 1's East Fume Hood. */
function RealisticChlorineCloud() {
  const pointsRef = useRef<THREE.Points>(null);
  const spriteTex = useMemo(createParticleTexture, []);
  useEffect(() => () => spriteTex.dispose(), [spriteTex]);

  const count = 42;
  const positions = useMemo(() => new Float32Array(count * 3), []);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const cyc = (t * 0.34 + i / count) % 1;
      // Billows inside the hood and spills slightly toward -X (into room) while sash is raised
      positions[i * 3] = -cyc * 0.62 + Math.sin(i * 1.7 + t * 1.4) * 0.16;
      positions[i * 3 + 1] = 0.15 + cyc * 0.95 + Math.cos(i * 2.1 + t) * 0.08;
      positions[i * 3 + 2] = Math.sin(i * 2.7 + t * 0.9) * 0.55;
    }
    (pointsRef.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <group>
      <points ref={pointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={spriteTex}
          size={0.44}
          color="#a3e635"
          transparent
          opacity={0.44}
          depthWrite={false}
        />
      </points>
      <pointLight position={[-0.25, 0.45, 0]} color="#bef264" intensity={1.45} distance={4.2} />
    </group>
  );
}

/** Hissing pressurized gas jet plume on open Bench 2 Gas Manifold. */
function GasLeakJetFX() {
  const ref = useRef<THREE.Points>(null);
  const spriteTex = useMemo(createParticleTexture, []);
  useEffect(() => () => spriteTex.dispose(), [spriteTex]);
  const positions = useMemo(() => new Float32Array(18 * 3), []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < 18; i++) {
      const p = (t * 1.8 + i / 18) % 1;
      positions[i * 3] = Math.sin(i * 3.1 + t * 5) * p * 0.09;
      positions[i * 3 + 1] = 0.28 + p * 0.48;
      positions[i * 3 + 2] = Math.cos(i * 2.4 + t * 5) * p * 0.09;
    }
    (ref.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={spriteTex} size={0.14} color="#bae6fd" transparent opacity={0.45} depthWrite={false} />
    </points>
  );
}

function SingleHazardNode({
  hazard,
  cameraMode,
  onClick,
}: {
  hazard: RescueHazardRuntime;
  cameraMode: 'fps' | 'overview';
  onClick: () => void;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const flaring = hazard.flareUntil > Date.now();

  useFrame(({ clock }) => {
    if (ringRef.current && !hazard.solved) {
      const s = 1 + Math.sin(clock.elapsedTime * 6.2) * 0.12;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group
      position={hazard.position}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (cameraMode === 'overview') {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* Active 3D Hazard Models & Shaders */}
      {!hazard.solved && (hazard.kind === 'ethanol_fire' || hazard.kind === 'sodium_fire') && (
        <ShaderFireHazard
          isSodium={hazard.kind === 'sodium_fire'}
          intensity={hazard.intensity}
          flaring={flaring}
        />
      )}
      {!hazard.solved && hazard.kind === 'acid_spill' && (
        <RealisticAcidSpill progress={hazard.progress} flaring={flaring} />
      )}
      {hazard.kind === 'mercury_spill' && (
        <RealisticMercurySpill progress={hazard.progress} solved={hazard.solved} />
      )}
      {!hazard.solved && hazard.kind === 'chlorine_leak' && <RealisticChlorineCloud />}
      {!hazard.solved && hazard.kind === 'gas_valve_open' && <GasLeakJetFX />}

      {/* Crisp Mode 1 Solved Physical Aftermath */}
      {hazard.solved && hazard.kind === 'ethanol_fire' && (
        <group>
          <Solid size={[0.62, 0.028, 0.48]} at={[0, 0.015, 0]} color="#c97a63" roughness={0.92} rounded />
          <AssetLabel
            lines={['ĐÃ CÔ LẬP O₂ · AN TOÀN']}
            size={[0.38, 0.07]}
            at={[0, 0.031, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            paper="#f4efe2"
            ink="#14532d"
          />
        </group>
      )}
      {hazard.solved && hazard.kind === 'sodium_fire' && (
        <group>
          <mesh position={[0, 0.07, 0]} castShadow>
            <coneGeometry args={[0.34, 0.16, 28]} />
            <meshStandardMaterial color="#e5cd8a" roughness={0.96} />
          </mesh>
        </group>
      )}
      {hazard.solved && hazard.kind === 'acid_spill' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <circleGeometry args={[0.4, 28]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.94} transparent opacity={0.88} />
          </mesh>
          <group position={[-0.42, 0, 0.22]} scale={0.72}>
            <WarningConeAsset />
          </group>
          <group position={[0.42, 0, -0.22]} scale={0.72}>
            <WarningConeAsset />
          </group>
        </group>
      )}

      {/* Subtle surface target ring */}
      {!hazard.solved && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
          <ringGeometry args={[0.38, 0.45, 32]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.68} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Pure WebGL 3D Billboard Sign (depth-occluded, zero DOM portals, clickable in Overview) */}
      {(cameraMode === 'overview' || !hazard.solved) && (
        <Billboard
          position={[
            hazard.kind === 'chlorine_leak' ? -0.55 : 0,
            hazard.kind === 'mercury_spill' ? 0.62 : 0.86,
            0,
          ]}
          follow
        >
          <group
            onClick={(e) => {
              if (cameraMode === 'overview') {
                e.stopPropagation();
                onClick();
              }
            }}
          >
            <AssetLabel
              lines={[
                hazard.solved
                  ? `✓ ${hazard.shortLabel}`
                  : hazard.progress >= 0.08
                    ? `! ${hazard.shortLabel} (${Math.round(hazard.progress * 10) * 10}%)`
                    : `! ${hazard.shortLabel}`,
                hazard.zoneLabel,
              ]}
              size={[0.62, 0.16]}
              paper={hazard.solved ? '#ecfdf5' : '#fff1f2'}
              ink={hazard.solved ? '#065f46' : '#be123c'}
              hazard={!hazard.solved}
            />
          </group>
        </Billboard>
      )}
    </group>
  );
}

export const Rescue3DHazards: React.FC<{
  onHazardClick: (hazardId: string, interactPos: [number, number]) => void;
}> = ({ onHazardClick }) => {
  const hazards = useRescue3DStore((s) => s.hazards);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);

  return (
    <group name="rescue-3d-hazards">
      {hazards.map((h) => (
        <SingleHazardNode
          key={h.id}
          hazard={h}
          cameraMode={cameraMode}
          onClick={() => onHazardClick(h.id, h.interactPos)}
        />
      ))}
    </group>
  );
};
