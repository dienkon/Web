import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BrushAsset,
  GripHandAsset,
  HeldPanAsset,
  NozzleAsset,
} from '../components/3d/assets/ActorAssets';
import { SleeveCuffAsset } from '../components/3d/assets/ClothingParts';
import { ExtinguisherAsset, ScoopAsset } from '../components/3d/assets/EmergencyAssets';
import { ReagentBottleAsset } from '../components/3d/assets/LabwareAssets';
import { AssetLabel, Solid } from '../components/3d/assets/AssetPrimitives';
import { WARDROBE } from '../components/3d/assets/wardrobe';
import { MutableTubeGeometry } from '../components/3d/fps/MutableTubeGeometry';
import { useStore } from '../store/useStore';
import { useReducedLabMotion } from '../systems/device/useReducedLabMotion';
import { RescueBucketAsset } from './Rescue3DMap';
import { rescueAvatarRef, useRescue3DStore } from './useRescue3DStore';

function HeldExtinguisherHose({ meshRef }: { meshRef: React.RefObject<THREE.Mesh | null> }) {
  const geometry = useMemo(() => new MutableTubeGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh name="rescue-held-hose" ref={meshRef} geometry={geometry}>
      <meshStandardMaterial color="#17202d" roughness={0.78} />
    </mesh>
  );
}

/** Unfolded woven fiberglass fire blanket gripped in both hands in First-Person view. */
function HeldFireBlanketAsset() {
  return (
    <group name="rescue-held-blanket">
      {/* Main woven fiberglass drape */}
      <Solid size={[0.56, 0.38, 0.018]} at={[0, -0.14, -0.02]} color="#c97a63" roughness={0.92} rounded />
      <Solid size={[0.56, 0.028, 0.024]} at={[0, 0.05, -0.02]} color="#9e5a49" rounded />
      {/* Black Kevlar pull-tab handles */}
      {[-0.19, 0.19].map((x) => (
        <Solid key={x} size={[0.036, 0.11, 0.026]} at={[x, 0.09, -0.015]} color="#1e293b" rounded />
      ))}
      <AssetLabel
        lines={['CHĂN CHỮA CHÁY · SỢI THỦY TINH', 'PHỦ KÍN CÔ LẬP O₂']}
        size={[0.38, 0.11]}
        at={[0, -0.09, -0.008]}
        paper="#f4efe2"
        ink="#7c2d12"
      />
    </group>
  );
}

/**
 * First-Person Arms & Authentic Mode 1 3D Equipment Viewmodels for Mode 2 Lab Rescue.
 * Renders lab coat cuffs, nitrile gloves (when PPE equipped), inertial sway, walk bobbing,
 * and active recoil/pouring/smothering animations across all 6 emergency tools.
 */
export const RescueFPSHands: React.FC = () => {
  const { camera } = useThree();
  const reduced = useReducedLabMotion();
  const character = useStore((s) => s.character);

  const phase = useRescue3DStore((s) => s.phase);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const hasPPE = useRescue3DStore((s) => s.hasPPE);
  const carriedTool = useRescue3DStore((s) => s.carriedTool);
  const isUsingTool = useRescue3DStore((s) => s.isUsingTool);

  const rootRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const nozzleAimRef = useRef<THREE.Group>(null);
  const valveAnchor = useRef<THREE.Object3D>(null);
  const nozzleAnchor = useRef<THREE.Object3D>(null);
  const hoseMesh = useRef<THREE.Mesh>(null);

  const squeezeState = useRef({ squeezing: false, pinPulled: true });
  const prevCamRot = useRef(new THREE.Euler());
  const swayOffset = useRef(new THREE.Vector2(0, 0));
  const walkBobTimer = useRef(0);
  const actionAnim = useRef(0);
  const hoseTimer = useRef(0);
  const hosePoints = useMemo(
    () => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    []
  );

  const handColor = hasPPE ? WARDROBE.glove : character.skinTone || '#F7D3BA';

  useFrame(({ clock }, rawDelta) => {
    if (!rootRef.current || phase !== 'playing' || cameraMode !== 'fps') return;
    const dt = Math.min(rawDelta, 0.05);

    const activeUse = isUsingTool && Boolean(carriedTool);
    squeezeState.current.squeezing = activeUse && carriedTool === 'co2';
    squeezeState.current.pinPulled = true;

    // 1. Lock viewmodel root to first-person camera
    rootRef.current.position.copy(camera.position);
    rootRef.current.quaternion.copy(camera.quaternion);

    // 2. Inertial look sway
    const dPitch =
      THREE.MathUtils.euclideanModulo(camera.rotation.x - prevCamRot.current.x + Math.PI, Math.PI * 2) - Math.PI;
    const dYaw =
      THREE.MathUtils.euclideanModulo(camera.rotation.y - prevCamRot.current.y + Math.PI, Math.PI * 2) - Math.PI;
    prevCamRot.current.copy(camera.rotation);

    const targetSwayX = reduced ? 0 : THREE.MathUtils.clamp(-dYaw * 0.12, -0.04, 0.04);
    const targetSwayY = reduced ? 0 : THREE.MathUtils.clamp(dPitch * 0.12, -0.04, 0.04);
    swayOffset.current.x = THREE.MathUtils.damp(swayOffset.current.x, targetSwayX, 10, dt);
    swayOffset.current.y = THREE.MathUtils.damp(swayOffset.current.y, targetSwayY, 10, dt);

    // 3. Harmonic walk bobbing + idle breathing
    let bobX = 0;
    let bobY = 0;
    if (rescueAvatarRef.isMoving && !reduced) {
      walkBobTimer.current += dt * (rescueAvatarRef.isSprinting ? 12.5 : 9.5);
      bobX = Math.sin(walkBobTimer.current) * 0.013;
      bobY = Math.abs(Math.cos(walkBobTimer.current)) * 0.011 - 0.005;
    } else if (!reduced) {
      const idle = clock.elapsedTime * 1.9;
      bobX = Math.sin(idle) * 0.002;
      bobY = Math.cos(idle * 2) * 0.002;
    }

    // 4. Tool discharge / scooping / pouring / smothering animation
    actionAnim.current = THREE.MathUtils.damp(actionAnim.current, activeUse ? 1 : 0, 16, dt);
    const pulse = activeUse && !reduced ? Math.sin(clock.elapsedTime * 14) * 0.12 : 0;

    const baseY = carriedTool ? -0.21 : -0.36;
    const recoilZ =
      carriedTool === 'co2'
        ? actionAnim.current * 0.038
        : carriedTool === 'blanket'
          ? -actionAnim.current * 0.14 // lunge forward to smother
          : -actionAnim.current * 0.05;

    const posX = swayOffset.current.x + bobX;
    const posY = baseY + swayOffset.current.y + bobY;
    const posZ = -0.7 - recoilZ;

    if (rightArmRef.current) {
      rightArmRef.current.position.set(0.26 + posX * 0.5, posY + pulse * 0.04, posZ);
      const tiltPitch =
        carriedTool === 'sulfur' || carriedTool === 'water_bucket'
          ? -0.25 - actionAnim.current * 0.45
          : carriedTool === 'sand' || carriedTool === 'spill_kit'
            ? -0.25 + pulse * 0.35 - actionAnim.current * 0.18
            : -0.25 + (squeezeState.current.squeezing ? 0.08 : 0);
      rightArmRef.current.rotation.set(tiltPitch, 0.15 - swayOffset.current.x * 2, -0.08);
    }

    if (leftArmRef.current) {
      leftArmRef.current.position.set(-0.22 + posX * 0.5, posY, posZ);
      leftArmRef.current.rotation.set(
        -0.28 - (carriedTool === 'blanket' ? actionAnim.current * 0.2 : 0),
        -0.18 + swayOffset.current.x * 2,
        0.08
      );
    }

    if (nozzleAimRef.current && leftArmRef.current) {
      nozzleAimRef.current.quaternion.copy(leftArmRef.current.quaternion).invert();
    }

    // Update curved rubber CO2 extinguisher hose at 30 Hz
    hoseTimer.current += dt;
    if (
      carriedTool === 'co2' &&
      hoseMesh.current &&
      valveAnchor.current &&
      nozzleAnchor.current &&
      hoseTimer.current >= 1 / 30
    ) {
      hoseTimer.current = 0;
      rootRef.current.updateWorldMatrix(true, true);
      valveAnchor.current.getWorldPosition(hosePoints[0]);
      nozzleAnchor.current.getWorldPosition(hosePoints[3]);
      rootRef.current.worldToLocal(hosePoints[0]);
      rootRef.current.worldToLocal(hosePoints[3]);
      hosePoints[1].lerpVectors(hosePoints[0], hosePoints[3], 0.32);
      hosePoints[1].y -= 0.12;
      hosePoints[2].lerpVectors(hosePoints[0], hosePoints[3], 0.75);
      hosePoints[2].y -= 0.1;
      (hoseMesh.current.geometry as MutableTubeGeometry).update(hosePoints);
    }
  });

  if (phase !== 'playing' || cameraMode !== 'fps') return null;

  return (
    <group name="rescue-fps-hands" ref={rootRef} renderOrder={999} raycast={() => null}>
      {carriedTool === 'co2' && <HeldExtinguisherHose meshRef={hoseMesh} />}

      {/* RIGHT ARM (Primary Action Hand) */}
      <group ref={rightArmRef}>
        <group position={[0.02, 0.01, 0.238]} rotation={[Math.PI - 0.55, 0, -0.12]}>
          <SleeveCuffAsset
            coat={hasPPE}
            gloved={hasPPE}
            skin={character.skinTone}
            shirt={character.shirtColor}
            length={0.36}
            radius={0.045}
          />
        </group>

        <group position={[0.02, 0.04, 0.22]}>
          <group rotation={[-0.55, 0, Math.PI]}>
            <GripHandAsset color={handColor} gloved={hasPPE} pose={carriedTool ? 'grip' : 'relaxed'} centered />
          </group>

          {/* 1. CO2 Fire Extinguisher Cylinder */}
          {carriedTool === 'co2' && (
            <group scale={0.65} position={[-0.02, -0.325, -0.015]} rotation={[0.08, -0.1, 0.05]}>
              <ExtinguisherAsset type="co2" carried squeezeState={squeezeState} />
              <object3D ref={valveAnchor} position={[0.02, 0.458, 0]} />
            </group>
          )}

          {/* 2. Fiberglass Fire Blanket (Centered across both hands) */}
          {carriedTool === 'blanket' && (
            <group position={[-0.24, -0.02, -0.08]} rotation={[0.35, 0, 0]}>
              <HeldFireBlanketAsset />
            </group>
          )}

          {/* 3. Class-D Sand Scoop */}
          {carriedTool === 'sand' && (
            <group position={[0, -0.04, -0.16]} rotation={[0.25, Math.PI, 0]} scale={0.92}>
              <ScoopAsset />
              <mesh position={[0, 0.022, 0]}>
                <boxGeometry args={[0.095, 0.022, 0.115]} />
                <meshStandardMaterial color="#e5cd8a" roughness={0.95} />
              </mesh>
              <object3D name="rescue-muzzle" position={[0, 0.03, 0.08]} />
            </group>
          )}

          {/* 4. Spill Kit NaHCO3 Scoop / Pan */}
          {carriedTool === 'spill_kit' && (
            <group position={[0, -0.215, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <HeldPanAsset />
              <mesh position={[0, 0.018, 0.01]}>
                <boxGeometry args={[0.13, 0.018, 0.12]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.92} />
              </mesh>
              <object3D name="rescue-muzzle" position={[0, 0.03, 0.1]} />
            </group>
          )}

          {/* 5. Sulfur Powder Bottle (S8) */}
          {carriedTool === 'sulfur' && (
            <group position={[-0.01, -0.14, -0.04]} rotation={[0.35, -0.25, 0.1]} scale={0.95}>
              <ReagentBottleAsset color="#eab308" cap={false} />
              <object3D name="rescue-muzzle" position={[0, 0.31, 0]} />
            </group>
          )}

          {/* 6. Clean Water Bucket */}
          {carriedTool === 'water_bucket' && (
            <group position={[-0.14, -0.28, -0.08]} rotation={[0.25, 0, 0]} scale={0.78}>
              <RescueBucketAsset variant="water" />
              <object3D name="rescue-muzzle" position={[0, 0.3, -0.12]} />
            </group>
          )}
        </group>
      </group>

      {/* LEFT ARM (Support / Nozzle / Bucket Hand) */}
      <group ref={leftArmRef}>
        <group position={[-0.02, 0.01, 0.238]} rotation={[Math.PI - 0.55, 0, 0.12]}>
          <SleeveCuffAsset
            coat={hasPPE}
            gloved={hasPPE}
            skin={character.skinTone}
            shirt={character.shirtColor}
            length={0.36}
            radius={0.045}
          />
        </group>

        <group position={[-0.02, 0.04, 0.22]}>
          <group rotation={[-0.55, 0, Math.PI]}>
            <GripHandAsset
              color={handColor}
              gloved={hasPPE}
              pose={carriedTool ? 'grip' : 'relaxed'}
              left
              centered
            />
          </group>

          {/* Left hand aims the flared CO2 Discharge Horn */}
          {carriedTool === 'co2' && (
            <group ref={nozzleAimRef} position={[0, 0.01, -0.06]}>
              <object3D ref={nozzleAnchor} position={[0, 0, 0.06]} />
              <object3D name="rescue-muzzle" position={[0, 0, -0.08]} />
              <group position={[0, 0, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
                <NozzleAsset />
              </group>
            </group>
          )}

          {/* Left hand carries Class-D Sand Bucket */}
          {carriedTool === 'sand' && (
            <group position={[0.04, -0.28, -0.04]} scale={0.68}>
              <RescueBucketAsset variant="sand" />
            </group>
          )}

          {/* Left hand holds Spill Kit Sweeper Brush */}
          {carriedTool === 'spill_kit' && (
            <group position={[0, -0.17, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
              <BrushAsset />
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
