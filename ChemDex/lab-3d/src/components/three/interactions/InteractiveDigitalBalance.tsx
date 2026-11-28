import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../../../store/useAppStore';
import { LAB_PHYSICS, calculateVesselMass, getBalanceDisplayValue } from '../../../engine/interactionEngine';
import { labSound } from '../../../utils/audio';
import { useToolDock } from '../../../handling/toolDock';
import { useInstrumentStore } from '../../../handling/instrumentState';
import { simulationFrameDt } from '../../../core/clock';
import { inspectBalanceLoad } from '../../../handling/vesselRest';
import { balanceLoadProblem, tareBalance } from '../../../handling/instrumentOperations';
import { balanceTargetReading } from '../../../handling/balanceObservation';

const { BALANCE_PAN_OFFSET_Z, BALANCE_PAN_RADIUS, BALANCE_PAN_TOP_OFFSET_Y } = LAB_PHYSICS;

export const InteractiveDigitalBalance = React.memo(function InteractiveDigitalBalance({
  position: initialPosition = LAB_PHYSICS.BALANCE_POSITION,
  publishReadings = false,
}: {
  position?: [number, number, number];
  publishReadings?: boolean;
}) {
  const dock = useToolDock('balance', initialPosition, next => { LAB_PHYSICS.BALANCE_POSITION = next; });
  const position = dock.position;
  const vessels = useAppStore(state => state.vessels);
  const language = useAppStore(state => state.language);
  const tareMass = useInstrumentStore(state => state.balanceTare_g);
  const epoch = useAppStore(state => state.pourEpoch);
  const [isHovered, setIsHovered] = useState(false);

  const draggingVesselId = useAppStore(state => state.draggingVesselId);

  const load = useMemo(() => inspectBalanceLoad(vessels, position, draggingVesselId, dock.dragging),
    [dock.dragging, vessels, position, draggingVesselId]);

  const placedVessel = load.vessel;
  const problem = balanceLoadProblem(load, language);
  const rawMass = placedVessel ? calculateVesselMass(placedVessel) : 0.0;
  const netMass = rawMass - tareMass;

  const displayRef = useRef<any>(null);
  const statusRef = useRef<any>(null);
  const settledMassRef = useRef(netMass);
  const settleProgressRef = useRef(1.0);
  const displayTimeRef = useRef(0);

  // When weight changes, initiate brief 0.6s stabilization jitter
  const lastTargetMass = useRef(netMass);
  const measurementKey = `${epoch}:${placedVessel?.id}:${placedVessel?.effectSampleRevision ?? 0}:${tareMass}:${position}:${placedVessel?.position}`;
  const lastMeasurementKey = useRef(measurementKey);
  if (lastMeasurementKey.current !== measurementKey || Math.abs(lastTargetMass.current - netMass) > 0.05) {
    lastMeasurementKey.current = measurementKey;
    lastTargetMass.current = netMass;
    settleProgressRef.current = 0;
  }
  useEffect(() => () => {
    if (publishReadings) useInstrumentStore.getState().publishBalanceObservation(null);
  }, [publishReadings]);

  useFrame((_, delta) => {
    const dt = simulationFrameDt(delta, useAppStore.getState());
    if (problem) {
      if (publishReadings) useInstrumentStore.getState().publishBalanceObservation(null);
      settleProgressRef.current = 0;
      if (displayRef.current) displayRef.current.text = '— g';
      if (statusRef.current) statusRef.current.text = problem;
      return;
    }
    displayTimeRef.current += dt;
    settleProgressRef.current = Math.min(1.0, settleProgressRef.current + dt * 2.2);
    settledMassRef.current = THREE.MathUtils.lerp(settledMassRef.current, netMass, 1 - Math.exp(-dt * 8));
    const isSettled = settleProgressRef.current >= 0.95 && Math.abs(settledMassRef.current - netMass) < 0.005;
    const text = getBalanceDisplayValue(isSettled ? netMass : settledMassRef.current, displayTimeRef.current, isSettled);
    if (publishReadings) useInstrumentStore.getState().publishBalanceObservation(placedVessel ? {
      epoch, vesselId: placedVessel.id, sampleRevision: placedVessel.effectSampleRevision ?? 0,
      tare_g: tareMass, target_g: balanceTargetReading(placedVessel, tareMass), value_g: Number.parseFloat(text),
      point: [...placedVessel.position], balancePosition: [...position], settled: isSettled,
    } : null);
    if (statusRef.current) statusRef.current.text = load.status === 'empty'
      ? (language === 'en' ? 'Pan empty' : 'Đĩa cân trống')
      : isSettled ? (language === 'en' ? 'Stable' : 'Đã ổn định')
        : (language === 'en' ? 'Settling' : 'Đang ổn định');

    if (displayRef.current) {
      if (displayRef.current.text !== text) displayRef.current.text = text;
    }
  });

  const handleTare = (e: any) => {
    e.stopPropagation();
    if (dock.moveMode) return;
    if (tareBalance().ok) {
      labSound.playTap();
      settleProgressRef.current = 0;
    }
  };

  return (
    <group name="tool-balance" position={position} onPointerDown={dock.onPointerDown}>
      {/* Precision Balance Cast Alloy Base Housing */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.2, 0.28, 2.0]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.15} />
      </mesh>

      {/* Front Chamfered Control Bezel */}
      <mesh position={[0, 0.08, 1.02]} rotation={[-0.22, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.18, 0.22, 0.12]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
      </mesh>

      {/* Heavy Stainless Steel Circular Weighing Pan (Draft Shield Pan) */}
      <mesh position={[0, BALANCE_PAN_TOP_OFFSET_Y - 0.025, BALANCE_PAN_OFFSET_Z]} receiveShadow castShadow>
        <cylinderGeometry args={[BALANCE_PAN_RADIUS, BALANCE_PAN_RADIUS, 0.05, 48]} />
        <meshStandardMaterial 
          color="#cbd5e1" 
          metalness={0.88} 
          roughness={0.18} 
        />
      </mesh>

      {/* Weighing Pan Center Ring Markings */}
      <mesh position={[0, BALANCE_PAN_TOP_OFFSET_Y + 0.001, BALANCE_PAN_OFFSET_Z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.32, 32]} />
        <meshBasicMaterial color="#94a3b8" />
      </mesh>

      {/* High-Contrast Digital Vacuum Fluorescent / Backlit LCD Screen */}
      <mesh position={[0, 0.16, 0.96]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[1.1, 0.32]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>

      {/* Glowing 7-Segment Green Digital Font Display */}
      <group position={[0, 0.16, 0.98]} rotation={[-0.22, 0, 0]}>
        <Text
          name="balance-reading"
          ref={displayRef}
          position={[0, 0.03, 0]}
          fontSize={0.10}
          color="#22c55e"
          anchorX="center"
          anchorY="middle"
        >
          0.00 g
        </Text>
        <Text name="balance-status" ref={statusRef} position={[0, -0.055, 0.002]}
          fontSize={0.035} maxWidth={1} color="#cbd5e1" anchorX="center" anchorY="middle">
          {language === 'en' ? 'Pan empty' : 'Đĩa cân trống'}
        </Text>
      </group>

      {/* Tare / Zero Precision Button */}
      <group
        name="balance-tare"
        position={[-0.68, 0.16, 0.98]}
        rotation={[-0.22, 0, 0]}
        onPointerDown={event => { if (dock.moveMode) dock.onPointerDown(event); else handleTare(event); }}
        onClick={event => event.stopPropagation()}
        onPointerOver={(e) => {
          e.stopPropagation();
          setIsHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setIsHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <boxGeometry args={[0.32, 0.14, 0.04]} />
          <meshStandardMaterial 
            color={isHovered ? '#3b82f6' : '#2563eb'} 
            roughness={0.3} 
          />
        </mesh>
        <Text
          fontSize={0.06}
          color="#ffffff"
          position={[0, 0, 0.03]}
          anchorX="center"
          anchorY="middle"
        >
          TARE
        </Text>
      </group>

      {/* Brand & Specification Plate */}
      <group position={[0.62, 0.16, 0.98]} rotation={[-0.22, 0, 0]}>
        <Text
          fontSize={0.055}
          color="#64748b"
          anchorX="center"
          anchorY="middle"
        >
          LAB-200g
        </Text>
      </group>

      {/* Leveling Bubble Indicator on Top Right */}
      <group position={[0.85, 0.285, 0.65]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.02, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.012, 0]}>
          <circleGeometry args={[0.07, 16]} />
          <meshBasicMaterial color="#86efac" />
        </mesh>
        <mesh position={[0.01, 0.015, -0.01]}>
          <circleGeometry args={[0.025, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  );
});
