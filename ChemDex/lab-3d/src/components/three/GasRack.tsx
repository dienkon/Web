import React from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { tickRig, useGasRig } from '../GasBench';
import { gasOpacity } from '../../engine/gasEquilibrium';
import { simulationFrameDt } from '../../core/clock';
import { useAppStore } from '../../store/useAppStore';

function Disc({ radius, height, y, color }: { radius: number; height: number; y: number; color: string }) {
  return (
    <mesh position-y={y}>
      <cylinderGeometry args={[radius, radius, height, 48]} />
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.15} />
    </mesh>
  );
}
export function GasRack({ position }: { position: [number, number, number] }) {
  const { mode, samples } = useGasRig();
  useFrame((_, dt) => tickRig(simulationFrameDt(dt, useAppStore.getState())));
  const syringe = mode === 'compression';
  const r = syringe ? 0.39 : samples.length === 2 ? 0.33 : 0.267;
  const narrow = useThree((state) => state.size.width < 600);
  const scale = syringe ? 0.63 : narrow ? 0.77 : 1;
  return (
    <group position={[position[0], position[1] - 1 + scale, position[2]]} scale={scale}>
      <mesh position={[0, -0.03, -0.48]}>
        <boxGeometry args={[syringe ? 1.16 : 2.19, 1.57, 0.045]} />
        <meshStandardMaterial color="#f5f9fb" roughness={0.8} />
      </mesh>
      <mesh position-y={-0.89}>
        <boxGeometry args={[syringe ? 1.16 : 2.19, 0.17, 1.03]} />
        <meshStandardMaterial color="#20394a" roughness={0.45} />
      </mesh>
      {samples.map((s, i) => {
        const h = (1.32 * s.volume) / (syringe ? 50 : s.volume);
        const accent = syringe
          ? '#0a887d'
          : samples.length === 2
            ? '#544888'
            : ['#277ac6', '#5c777d', '#d85339'][i];
        return (
          <group
            key={i}
            position={[(i - (samples.length - 1) / 2) * (samples.length === 2 ? 0.93 : 0.72), -0.76, 0]}
          >
            <Disc radius={r + 0.047} height={0.12} y={0} color="#e8eef1" />
            <mesh position-y={0.72} renderOrder={6}>
              <cylinderGeometry args={[r + 0.015, r + 0.015, 1.42, 64, 1, true]} />
              <meshStandardMaterial
                transparent
                opacity={0.095}
                color="#d5efff"
                side={DoubleSide}
                depthWrite={false}
                roughness={0.1}
              />
            </mesh>
            <mesh position-y={0.06 + h / 2} renderOrder={5}>
              <cylinderGeometry args={[r, r, h, 64]} />
              <meshBasicMaterial
                transparent
                opacity={gasOpacity(mode, s)}
                color={mode === 'iodine' ? '#7c28a7' : '#9c3e12'}
                depthWrite={false}
              />
            </mesh>
            <Disc radius={r + 0.036} height={0.055} y={1.44} color="#a9bfca" />
            {syringe ? (
              <group position-y={0.06 + h}>
                <Disc radius={r} height={0.09} y={0.045} color="#183343" />
                <Disc radius={0.073} height={1.05} y={0.61} color="#a2b5bf" />
                <Disc radius={0.31} height={0.09} y={1.17} color={accent} />
              </group>
            ) : (
              <Disc radius={r + 0.025} height={0.12} y={1.52} color={accent} />
            )}
            {Array.from({ length: 11 }, (_, j) => (
              <mesh key={j} position={[-r * 0.3, 0.06 + (1.32 * j) / 10, r + 0.01]} renderOrder={7}>
                <boxGeometry args={[j % 2 ? 0.067 : 0.13, 0.012, 0.012]} />
                <meshBasicMaterial color="#354754" />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}
