import { indicatorLamp } from '../../engine/schoolCell';
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import type { VesselState } from '../../types/chemistry';

const ignore = () => null;

export function ConductivityProbe({ vessel }: { vessel: VesselState }) {
  const lit = indicatorLamp(vessel);
  if (lit === null) return null;
  return (
    <group name="conductivity-probe">
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.23, 0.15, 0]} raycast={ignore}>
          <cylinderGeometry args={[0.03, 0.03, 2.15, 20]} />
          <meshStandardMaterial color="#728396" metalness={0.75} roughness={0.4} />
        </mesh>
      ))}
      <mesh position-y={1.23} raycast={ignore}>
        <boxGeometry args={[0.66, 0.16, 0.25]} />
        <meshStandardMaterial color="#253448" />
      </mesh>
      <mesh position-y={1.35} raycast={ignore}>
        <sphereGeometry args={[0.11, 24, 16]} />
        <meshStandardMaterial
          color={lit ? '#fff7a4' : '#96a7a9'}
          emissive={lit ? '#ffcf36' : '#000000'}
          emissiveIntensity={lit ? 2 : 0}
        />
      </mesh>
      {lit && <pointLight position={[0, 1.44, 0.1]} intensity={0.32} distance={1.7} color="#ffda64" />}
    </group>
  );
}

export function SchoolElectrodes({ vessel }: { vessel: VesselState }) {
  const cell = vessel.schoolCell!;
  const surface = vesselLiquidSurfaceY(vessel);
  const bottom = -0.85;
  const height = Math.max(0, surface - bottom);
  const bubbles = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!bubbles.current || !cell.current_A) return;
    for (let i = 0; i < bubbles.current.children.length; i++) {
      const bubble = bubbles.current.children[i];
      const phase = (cell.charge_C * 2.4 + i * 0.618) % 1;
      bubble.position.y = bottom + height * phase;
      bubble.scale.setScalar(0.012 + 0.014 * phase);
    }
  });
  return (
    <group name="school-cell">
      {[-1, 1].map((sign) => (
        <group key={sign} position-x={sign * 0.34}>
          <mesh position-y={0.28} raycast={ignore}>
            <cylinderGeometry args={[0.065, 0.065, 2.26, 32]} />
            <meshStandardMaterial color="#34363e" roughness={0.76} />
          </mesh>
          <mesh position-y={1.36} raycast={ignore}>
            <cylinderGeometry args={[0.088, 0.088, 0.24, 32]} />
            <meshStandardMaterial color={sign === 1 ? '#dc2626' : '#1e40af'} />
          </mesh>
          <mesh position-y={1.49} raycast={ignore}>
            <boxGeometry args={[0.098, 0.016, 0.018]} />
            <meshBasicMaterial color="white" />
          </mesh>
          {sign === 1 && (
            <mesh position-y={1.49} raycast={ignore}>
              <boxGeometry args={[0.018, 0.016, 0.098]} />
              <meshBasicMaterial color="white" />
            </mesh>
          )}
        </group>
      ))}
      {cell.copper_g > 0 && (
        <mesh position={[-0.34, bottom + height / 2, 0]} raycast={ignore}>
          <cylinderGeometry args={[0.068, 0.068, height, 32]} />
          <meshStandardMaterial
            transparent
            opacity={1 - Math.exp(-cell.copper_g * 800)}
            color="#be5e34"
            roughness={0.45}
            metalness={0.48}
          />
        </mesh>
      )}
      <group ref={bubbles} visible={cell.current_A > 0}>
        {Array.from({ length: cell.electrolyte === 'CuSO4' ? 10 : 20 }, (_, i) => (
          <mesh
            key={i}
            position={[0.34 + 0.092 * Math.cos(i * 2.4), bottom, 0.092 * Math.sin(i * 2.4)]}
            scale={0.014}
            raycast={ignore}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#e0f4ff" transparent opacity={0.76} roughness={0.16} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
