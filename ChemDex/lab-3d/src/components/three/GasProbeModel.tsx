import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Probe } from '../../engine/gasProbe';
import { cloudiness } from '../../engine/gasProbe';
import { getSoftParticleTexture } from '../../vfx/textures';
import { vesselInterior } from '../../science/vesselDimensions';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import type { VesselState } from '../../types/chemistry';

export function VesselProbe({ v }: { v: VesselState }) {
  const rim = vesselInterior(v.type).topY;
  const surface = vesselLiquidSurfaceY({ ...v, volume_ml: v.volume_ml + (v.foam_ml ?? 0) });
  return v.gasProbe && !v.isSealed ? <GasProbeModel p={v.gasProbe} rim={rim} floor={surface} /> : null;
}
export function GasProbeModel({ p, rim = 1, floor = -0.9 }: { p: Probe; rim?: number; floor?: number }) {
  const flame = useRef<THREE.Group>(null);
  useFrame(() => {
    if (flame.current) {
      const t = (1 - p.fuel) * 840;
      flame.current.rotation.z = 0.28 + 0.12 * Math.sin(t * 1.2);
      flame.current.scale.set(Math.sqrt(p.flame), p.flame * (0.95 + 0.075 * Math.sin(t * 1.8)), Math.sqrt(p.flame));
    }
  });
  const distance = Math.max(0, Math.min(1.43, rim - floor - 0.13));
  const y = rim + 0.34 * Math.max(0, 1 - p.depth / 0.27) - distance * Math.max(0, (p.depth - 0.27) / 0.73);
  const haze = cloudiness(p.dose);
  const charred = 0.11 + 0.69 * (1 - p.fuel);
  return (
    <group position={[0, y, 0]} name="gas-test-tip">
      {p.tool === 'lime' ? (
        <>
          <mesh position={[0, 1, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 2, 14]} />
            <meshStandardMaterial color="#93bccf" metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <sphereGeometry args={[0.086, 24, 16]} />
            <meshPhysicalMaterial
              transparent
              opacity={0.4 + haze * 0.6}
              roughness={0.05 + haze * 0.65}
              color="#f4fcff"
              clearcoat={1}
            />
          </mesh>
        </>
      ) : (
        <>
          <group rotation={[0, 0, -0.09]}>
            <mesh position={[0, 1.08, 0]}>
              <boxGeometry args={[0.052, 2.15, 0.047]} />
              <meshStandardMaterial color="#dcb17c" roughness={0.86} />
            </mesh>
            <mesh position={[0, charred / 2, 0]}>
              <boxGeometry args={[0.054, charred, 0.049]} />
              <meshStandardMaterial color="#392624" />
            </mesh>
            <mesh scale={[0.048, 0.073, 0.047]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial
                color="#341d18"
                emissive="#ff3708"
                emissiveIntensity={p.glow * 2.6}
                toneMapped={false}
              />
            </mesh>
          </group>
          {p.glow > 0 && (
            <sprite scale={0.47 + p.flame * 0.42} renderOrder={9}>
              <spriteMaterial
                transparent
                depthWrite={false}
                opacity={p.glow * 0.69}
                blending={THREE.AdditiveBlending}
                color="#ff6920"
                map={getSoftParticleTexture(64)}
              />
            </sprite>
          )}
          {p.flame > 0.01 && (
            <group ref={flame}>
              <mesh position={[0, 0.123, 0]} scale={[0.077, 0.19, 0.065]} renderOrder={7}>
                <sphereGeometry args={[1, 16, 16]} />
                <meshBasicMaterial color="#ff7619" toneMapped={false} transparent depthWrite={false} opacity={0.73} />
              </mesh>
              <mesh position={[0, 0.29, 0]} renderOrder={7}>
                <coneGeometry args={[0.066, 0.31, 20]} />
                <meshBasicMaterial color="#ffb323" transparent depthWrite={false} opacity={0.76} toneMapped={false} />
              </mesh>
              <mesh position={[0, 0.1, 0]} scale={[0.049, 0.139, 0.048]} renderOrder={8}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshBasicMaterial color="#fff3a3" toneMapped={false} transparent depthWrite={false} />
              </mesh>
            </group>
          )}
          <pointLight intensity={0.16 * p.glow + 0.82 * p.flame} color="#ff9d46" distance={2.4} />
        </>
      )}
    </group>
  );
}
