import React, { useRef, useState, useEffect } from 'react';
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
import { LAB_3D_FONT } from '../../../render/labFont';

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
  const language = useAppStore(state => state.language);
  const [isHovered, setIsHovered] = useState(false);

  const displayRef = useRef<any>(null);
  const statusRef = useRef<any>(null);
  const initializedRef = useRef(false);
  const settledMassRef = useRef(0);
  const settleProgressRef = useRef(1.0);
  const displayTimeRef = useRef(0);
  const lastTargetMass = useRef(0);
  const lastMeasurementKey = useRef('');
  const lastPublishedNullRef = useRef(true);
  const lastPublishedKeyRef = useRef('');

  if (!initializedRef.current) {
    initializedRef.current = true;
    const initApp = useAppStore.getState();
    const initInst = useInstrumentStore.getState();
    const initLoad = inspectBalanceLoad(initApp.vessels, position, initApp.draggingVesselId, dock.dragging);
    const initVessel = initLoad.vessel;
    const initTare = initInst.balanceTare_g;
    const initNet = (initVessel ? calculateVesselMass(initVessel) : 0.0) - initTare;
    settledMassRef.current = initNet;
    lastTargetMass.current = initNet;
    lastMeasurementKey.current = `${initApp.pourEpoch}:${initVessel?.id ?? ''}:${initVessel?.effectSampleRevision ?? 0}:${initTare}:${position[0].toFixed(2)},${position[2].toFixed(2)}:${initVessel ? `${initVessel.position[0].toFixed(2)},${initVessel.position[2].toFixed(2)}` : ''}`;
  }

  useEffect(() => () => {
    if (publishReadings) useInstrumentStore.getState().publishBalanceObservation(null);
  }, [publishReadings]);

  useFrame((_, delta) => {
    const appState = useAppStore.getState();
    const instState = useInstrumentStore.getState();
    const dt = simulationFrameDt(delta, appState);
    const tareMass = instState.balanceTare_g;
    const epoch = appState.pourEpoch;
    const load = inspectBalanceLoad(appState.vessels, position, appState.draggingVesselId, dock.dragging);
    const placedVessel = load.vessel;
    const problem = balanceLoadProblem(load, appState.language);

    if (problem) {
      if (publishReadings && !lastPublishedNullRef.current) {
        lastPublishedNullRef.current = true;
        instState.publishBalanceObservation(null);
      }
      settleProgressRef.current = 0;
      if (displayRef.current && displayRef.current.text !== '— g') displayRef.current.text = '— g';
      if (statusRef.current && statusRef.current.text !== problem) statusRef.current.text = problem;
      return;
    }

    const rawMass = placedVessel ? calculateVesselMass(placedVessel) : 0.0;
    const netMass = rawMass - tareMass;
    const measurementKey = `${epoch}:${placedVessel?.id ?? ''}:${placedVessel?.effectSampleRevision ?? 0}:${tareMass}:${position[0].toFixed(2)},${position[2].toFixed(2)}:${placedVessel ? `${placedVessel.position[0].toFixed(2)},${placedVessel.position[2].toFixed(2)}` : ''}`;
    if (lastMeasurementKey.current !== measurementKey || Math.abs(lastTargetMass.current - netMass) > 0.05) {
      lastMeasurementKey.current = measurementKey;
      lastTargetMass.current = netMass;
      settleProgressRef.current = 0;
    }

    displayTimeRef.current += dt;
    settleProgressRef.current = Math.min(1.0, settleProgressRef.current + dt * 2.2);
    settledMassRef.current = THREE.MathUtils.lerp(settledMassRef.current, netMass, 1 - Math.exp(-dt * 8));
    const isSettled = settleProgressRef.current >= 0.95 && Math.abs(settledMassRef.current - netMass) < 0.005;
    const text = getBalanceDisplayValue(isSettled ? netMass : settledMassRef.current, displayTimeRef.current, isSettled);

    if (publishReadings) {
      const value_g = Number.parseFloat(text);
      const publishKey = `${measurementKey}|${value_g}|${isSettled ? 1 : 0}`;
      if (lastPublishedNullRef.current || lastPublishedKeyRef.current !== publishKey) {
        lastPublishedNullRef.current = false;
        lastPublishedKeyRef.current = publishKey;
        instState.publishBalanceObservation({
          epoch, vesselId: placedVessel?.id ?? null, sampleRevision: placedVessel?.effectSampleRevision ?? 0,
          tare_g: tareMass, target_g: balanceTargetReading(placedVessel, tareMass), value_g,
          point: placedVessel ? [...placedVessel.position] : null, balancePosition: [...position], settled: isSettled,
        });
      }
    }

    const nextStatus = load.status === 'empty'
      ? (appState.language === 'en' ? 'Pan empty' : 'Đĩa cân trống')
      : isSettled ? (appState.language === 'en' ? 'Stable' : 'Đã ổn định')
        : (appState.language === 'en' ? 'Settling' : 'Đang ổn định');
    if (statusRef.current && statusRef.current.text !== nextStatus) statusRef.current.text = nextStatus;

    if (displayRef.current && displayRef.current.text !== text) {
      displayRef.current.text = text;
    }
  });

  const handleTare = (e: any) => {
    e.stopPropagation();
    if (dock.moveMode) return;
    if (tareBalance().ok) {
      labSound.playTap();
    }
  };

  return (
    <group name="tool-balance" position={position} onPointerDown={dock.onPointerDown}>
      {/* Precision Balance Cast Alloy Base Housing */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.2, 0.28, 2.0]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.15} />
      </mesh>

      {/* Front Chamfered Control Bezel with Visible High-Contrast LCD & TARE Button */}
      <group position={[0, 0.11, 1.03]} rotation={[-0.36, 0, 0]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[2.18, 0.28, 0.10]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.08} />
        </mesh>

        {/* High-Contrast Digital Backlit LCD Screen (mounted proud of bezel front face z = +0.05) */}
        <mesh position={[0, 0.01, 0.053]}>
          <planeGeometry args={[1.04, 0.20]} />
          <meshBasicMaterial color="#0b1526" />
        </mesh>

        {/* Recessed LCD Frame Trim */}
        <mesh position={[0, 0.01, 0.051]}>
          <planeGeometry args={[1.09, 0.23]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>

        {/* Glowing 7-Segment Emerald Digital Font Display */}
        <group position={[0, 0.01, 0.058]}>
          <Text
            name="balance-reading"
            ref={displayRef}
            font={LAB_3D_FONT}
            position={[0, 0.03, 0]}
            fontSize={0.10}
            color="#4ade80"
            anchorX="center"
            anchorY="middle"
          >
            0.00 g
          </Text>
          <Text name="balance-status" ref={statusRef} font={LAB_3D_FONT} position={[0, -0.055, 0.002]}
            fontSize={0.035} maxWidth={1} color="#cbd5e1" anchorX="center" anchorY="middle">
            {language === 'en' ? 'Pan empty' : 'Đĩa cân trống'}
          </Text>
        </group>

        {/* Tare / Zero Precision Button */}
        <group
          name="balance-tare"
          position={[-0.78, 0.01, 0.058]}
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
            <boxGeometry args={[0.34, 0.14, 0.025]} />
            <meshStandardMaterial
              color={isHovered ? '#3b82f6' : '#2563eb'}
              roughness={0.3}
            />
          </mesh>
          <Text
            font={LAB_3D_FONT}
            fontSize={0.058}
            color="#ffffff"
            position={[0, 0, 0.016]}
            anchorX="center"
            anchorY="middle"
          >
            TARE
          </Text>
        </group>

        {/* Brand & Specification Plate */}
        <group position={[0.78, 0.01, 0.056]}>
          <Text
            font={LAB_3D_FONT}
            fontSize={0.052}
            color="#475569"
            anchorX="center"
            anchorY="middle"
          >
            LAB-200g
          </Text>
        </group>
      </group>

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
