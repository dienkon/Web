import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { simulationFrameDt } from '../../core/clock';
import { vesselOuterDimensions } from '../../science/vesselContours';
import { vesselBodyTransform } from '../../science/vesselScale';

const noPick = () => {};
export function BenchTorch() {
  const id = useAppStore((s) => s.torch?.targetId);
  const target = useAppStore((s) => (id ? s.vessels[id] : undefined));
  const flame = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const elapsed = useRef(0);
  useFrame((_, dt) => {
    const s = useAppStore.getState();
    if (!s.torch || !flame.current || !lamp.current) return;
    const t = (elapsed.current += simulationFrameDt(dt, s));
    const power = s.torch.power_W / 900;
    const jitter = 1 + 0.032 * Math.sin(56 * t) + 0.022 * Math.sin(81 * t);
    flame.current.scale.set(0.64 + 0.36 * power, (0.79 + 0.24 * power) * jitter, 0.64 + 0.36 * power);
    flame.current.rotation.x = 0.019 * Math.sin(27 * t);
    lamp.current.intensity = (0.035 + 0.16 * power) * jitter;
  });
  if (!target || target.isShattered || target.isSealed) return null;
  const { scale, offsetY } = vesselBodyTransform(target);
  const { bottomY } = vesselOuterDimensions(target.type);
  const center = target.type === 'crucible' ? 0.48 : 1.04;
  return (
    <group name="bench-torch" position={target.position} rotation={[0, 0.58, 0]}>
      <group position={[-center * scale, offsetY + (bottomY + 0.22) * scale, 0]} rotation={[0, 0, -2.03]}>
        <group position={[0, -0.61, 0]}>
          <mesh position={[0, -0.97, 0]} raycast={noPick}>
            <cylinderGeometry args={[0.127, 0.146, 0.66, 24]} />
            <meshStandardMaterial color="#0c587f" metalness={0.62} roughness={0.32} />
          </mesh>
          {[-1.275, -1.17, -0.716, -0.644].map((y) => (
            <mesh key={y} position={[0, y, 0]} raycast={noPick}>
              <cylinderGeometry args={[0.151, 0.151, 0.044, 24]} />
              <meshStandardMaterial color="#192b39" roughness={0.63} />
            </mesh>
          ))}
          <mesh position={[0, -0.52, 0]} raycast={noPick}>
            <cylinderGeometry args={[0.059, 0.145, 0.22, 24]} />
            <meshStandardMaterial color="#b48641" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.51, 0.111]} rotation={[Math.PI / 2, 0, 0]} raycast={noPick}>
            <cylinderGeometry args={[0.071, 0.071, 0.09, 12]} />
            <meshStandardMaterial color="#d45526" />
          </mesh>
          <mesh position={[0, -0.265, 0]} raycast={noPick}>
            <cylinderGeometry args={[0.046, 0.055, 0.33, 20]} />
            <meshStandardMaterial color="#bebfc2" metalness={0.8} roughness={0.31} />
          </mesh>
          <mesh position={[0, -0.07, 0]} raycast={noPick}>
            <cylinderGeometry args={[0.073, 0.063, 0.175, 24]} />
            <meshStandardMaterial color="#756554" metalness={0.76} roughness={0.27} />
          </mesh>
          <group ref={flame}>
            {[
              [0.71, 0.085, '#158aff', 0.32],
              [0.59, 0.063, '#20d4ff', 0.56],
              [0.37, 0.041, '#d7faff', 0.92],
            ].map(([h, r, c, a]) => (
              <mesh key={c} position={[0, Number(h) / 2, 0]} raycast={noPick}>
                <cylinderGeometry args={[0.003, Number(r), Number(h), 20]} />
                <meshBasicMaterial
                  color={String(c)}
                  transparent
                  opacity={Number(a)}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
          <pointLight ref={lamp} color="#5bbfff" position={[0, 0.42, 0]} distance={1.25} decay={2} />
        </group>
      </group>
    </group>
  );
}
