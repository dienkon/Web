import React, { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Group, type MeshBasicMaterial } from 'three';
import { useAppStore } from '../store/useAppStore';
import { PLATE_TOP_Y } from '../engine/hotPlateEnergy';

interface HotPlateProps {
  position: [number, number, number];
  plateId?: string;
  temperature_c?: number;
  setPoint_c?: number;
  isOn?: boolean;
}

export const HotPlate: React.FC<HotPlateProps> = React.memo(function HotPlate({
  position, plateId, temperature_c = 25, setPoint_c = 100, isOn = false,
}) {
  const led = useRef<MeshBasicMaterial>(null);
  const knob = useRef<Group>(null);
  const screen = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 80;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { texture, ctx: canvas.getContext('2d'), last: '' };
  }, []);
  useEffect(() => () => screen.texture.dispose(), [screen]);
  useFrame(() => {
    const state = plateId ? useAppStore.getState().vessels[plateId] : undefined;
    const on = state?.hotPlate?.isOn ?? isOn;
    const temp = state?.temperature_c ?? temperature_c;
    const target = state?.hotPlate?.setPoint_c ?? setPoint_c;
    const display = Math.round(temp) + ' °C';
    const status = on ? 'ON' : temp > 50 ? 'HOT' : 'OFF';
    const key = display + status + target;
    const { ctx } = screen;
    if (!ctx || key === screen.last) return;
    screen.last = key;
    if (knob.current) knob.current.rotation.z = (0.5 - (target - 25) / 325) * Math.PI * 1.5;
    if (led.current) led.current.color.set(temp > 50 ? '#ff4621' : on ? '#3cecb2' : '#263444');
    ctx.fillStyle = '#071924';
    ctx.fillRect(0, 0, 384, 80);
    ctx.textAlign = 'right';
    ctx.font = 'bold 60px monospace';
    ctx.fillStyle = temp > 50 ? '#ffb066' : '#9de6ed';
    ctx.fillText(display, 252, 61);
    ctx.font = 'bold 42px monospace';
    ctx.fillStyle = status === 'HOT' ? '#ff754d' : on ? '#74e6c3' : '#90a8b4';
    ctx.fillText(status, 365, 55);
    screen.texture.needsUpdate = true;
  });

  return (
    <group position={position}>
      {[-0.58, 0.58].map(x => [-0.56, 0.56].map(z => (
        <mesh key={x + ',' + z} position={[x, 0.023, z]}>
          <cylinderGeometry args={[0.087, 0.079, 0.046, 12]} />
          <meshStandardMaterial color="#162631" roughness={0.9} />
        </mesh>
      )))}
      <RoundedBox args={[1.5, 0.18, 1.5]} radius={0.045} smoothness={2} position={[0, 0.13, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#275361" roughness={0.35} metalness={0.32} />
      </RoundedBox>
      <RoundedBox args={[1.425, 0.028, 1.425]} radius={0.012} smoothness={1} position={[0, 0.223, 0]}>
        <meshStandardMaterial color="#8b9ba4" roughness={0.32} metalness={0.76} />
      </RoundedBox>
      <RoundedBox args={[1.4, 0.04, 1.4]} radius={0.014} smoothness={2} position={[0, PLATE_TOP_Y - 0.02, 0]} receiveShadow>
        <meshStandardMaterial color="#657780" roughness={0.48} />
      </RoundedBox>
      <group position={[0, 0.13, 0.751]}>
        <mesh position={[-0.1, 0, 0]}>
          <planeGeometry args={[0.58, 0.12]} />
          <meshBasicMaterial map={screen.texture} toneMapped={false} />
        </mesh>
        <mesh position={[-0.55, 0, 0]}>
          <circleGeometry args={[0.033, 18]} />
          <meshBasicMaterial ref={led} toneMapped={false} />
        </mesh>
        <group ref={knob} position={[0.46, 0, 0.035]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.084, 0.07, 24]} />
            <meshStandardMaterial color="#aebdc6" metalness={0.76} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.04, 0.036]}>
            <boxGeometry args={[0.012, 0.058, 0.003]} />
            <meshBasicMaterial color="#132c35" />
          </mesh>
        </group>
      </group>
    </group>
  );
});
