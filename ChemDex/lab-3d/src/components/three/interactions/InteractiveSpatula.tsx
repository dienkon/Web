import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore, getSolidMorphology } from '../../../store/useAppStore';
import { depositSpatula } from '../../../handling/instrumentOperations';
import { useToolDock } from '../../../handling/toolDock';
import { instrumentHome } from '../../../handling/instrumentCatalog';
import { simulationFrameDt } from '../../../core/clock';
import { RinsePoseMotion, rinseToolPose } from '../../../handling/instrumentRinseVisual';

const stainlessSteelMaterial = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.22,
  metalness: 0.85,
});

const gripMaterial = new THREE.MeshStandardMaterial({
  color: '#94a3b8',
  roughness: 0.45,
  metalness: 0.7,
});

interface InteractiveSpatulaProps {
  position?: [number, number, number];
}

export const InteractiveSpatula = React.memo(function InteractiveSpatula({
  position: initialPosition = instrumentHome('spatula'),
}: InteractiveSpatulaProps) {
  const dock = useToolDock('spatula', initialPosition);
  const position = dock.position;
  const activeTool = useAppStore(state => state.activeTool);
  const setActiveTool = useAppStore(state => state.setActiveTool);
  const targetVessel = useAppStore(state => state.selectedVesselId ? state.vessels[state.selectedVesselId] : undefined);
  const targetBurner = useAppStore(state => {
    const id = state.hoveredBurnerId || (!state.selectedVesselId ? state.selectedBurnerId : null);
    return id ? state.burners[id] : undefined;
  });
  const spatulaState = useAppStore(state => state.spatulaState);
  const transferring = useAppStore(state => state.pouringChemical?.source?.kind === 'spatula');
  const rinsing = useAppStore(state => state.instrumentRinse?.tool === 'spatula');

  const groupRef = useRef<THREE.Group>(null);
  const rinseMotion = useRef(new RinsePoseMotion());
  const isActive = activeTool === 'spatula' && !dock.moveMode && !rinsing;

  // Target world position: hovering above hovered/selected burner for flame-dipping, above selected vessel, or resting in rack
  const targetPos = useMemo(() => {
    if (isActive && targetBurner && spatulaState.chemical && spatulaState.mass_g > 0) {
      return new THREE.Vector3(
        targetBurner.position[0] - 0.12,
        targetBurner.position[1] + 1.65,
        targetBurner.position[2] + 0.14
      );
    }
    if (isActive && targetVessel) {
      return new THREE.Vector3(
        targetVessel.position[0] - 0.2,
        targetVessel.position[1] + 1.45,
        targetVessel.position[2] + 0.1
      );
    }
    return new THREE.Vector3(...position);
  }, [isActive, targetBurner, targetVessel, position, spatulaState.chemical, spatulaState.mass_g]);

  // The loaded dock tool gives way to the finite contact animation during transfer.
  useFrame((_, delta) => {
    if (!groupRef.current || transferring) return;
    const app = useAppStore.getState();
    const rinse = app.instrumentRinse?.tool === 'spatula' ? app.instrumentRinse : null;
    if (rinseMotion.current.apply(groupRef.current, rinse, rinse && rinseToolPose(rinse), {
      position: [targetPos.x, targetPos.y, targetPos.z], rotation: [isActive ? 0 : -Math.PI / 2, 0, isActive ? -0.2 : 0],
    }, simulationFrameDt(delta, app), app.pourEpoch)) { groupRef.current.visible = true; return; }
    groupRef.current.visible = dock.visible;
    if (app.isSimulationPaused) return;

    groupRef.current.position.lerp(targetPos, 1 - Math.exp(-delta * 8));

    const currentRotationZ = isActive ? -0.2 : 0;
    const currentRotationX = isActive ? 0 : -Math.PI / 2;
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, currentRotationZ, 1 - Math.exp(-delta * 10));
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, currentRotationX, delta * 10.0);

  });

  const handleSpatulaAction = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (dock.moveMode || transferring || rinsing || rinseMotion.current.hasPose) return;
    if (!isActive) { setActiveTool('spatula'); return; }
    void depositSpatula();
  };

  const hasSolid = Boolean(spatulaState.chemical && spatulaState.mass_g > 0);
  const solidColor = spatulaState.color || '#cbd5e1';
  const morphology = getSolidMorphology(spatulaState.chemical || '');

  if ((!dock.visible && !rinsing && !rinseMotion.current.hasPose) || transferring) return null;

  return (
    <group
      ref={groupRef}
      name="tool-spatula" visible={dock.visible || rinsing || rinseMotion.current.hasPose}
      position={position} rotation={isActive ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
      onPointerDown={event => { if (rinsing || rinseMotion.current.hasPose) event.stopPropagation(); else dock.onPointerDown(event); }}
      onClick={handleSpatulaAction}
      onPointerOver={() => { document.body.style.cursor = rinsing || rinseMotion.current.hasPose ? 'wait' : dock.moveMode ? 'grab' : 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
{/* Main Hexagonal/Cylindrical Stainless Steel Handle */}
      <mesh material={stainlessSteelMaterial} position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 1.6, 12]} />
      </mesh>

      {/* Knurled Anti-Slip Grip Sleeve in Center */}
      <mesh material={gripMaterial} position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.55, 16]} />
      </mesh>

      {/* Top Hanging Ring / Flat End Blade */}
      <mesh material={stainlessSteelMaterial} position={[0, 1.32, 0]}>
        <boxGeometry args={[0.06, 0.04, 0.012]} />
      </mesh>

      {/* Flattened Tapered Neck Transition */}
      <mesh material={stainlessSteelMaterial} position={[0, -0.38, 0]} castShadow>
        <boxGeometry args={[0.04, 0.22, 0.015]} />
      </mesh>

      {/* Spoon Scoop Blade (Dished curved tip) */}
      <group position={[0, -0.58, 0]} rotation={[0.12, 0, 0]}>
        <mesh material={stainlessSteelMaterial} castShadow receiveShadow>
          <boxGeometry args={[0.075, 0.24, 0.012]} />
        </mesh>
        {/* Slightly curved side lips */}
        <mesh material={stainlessSteelMaterial} position={[-0.038, 0, 0.008]}>
          <boxGeometry args={[0.008, 0.22, 0.016]} />
        </mesh>
        <mesh material={stainlessSteelMaterial} position={[0.038, 0, 0.008]}>
          <boxGeometry args={[0.008, 0.22, 0.016]} />
        </mesh>

        {/* 3D Reagent Heap on Spatula Tip (Matches authentic physical morphology) */}
        {hasSolid && (
          <group position={[0, -0.02, 0.02]}>
            {morphology === 'RIBBON' ? (
              <mesh position={[0, 0.02, 0.01]} rotation={[0.3, 0.2, -0.4]}>
                <torusGeometry args={[0.035, 0.008, 6, 16, Math.PI * 1.5]} />
                <meshStandardMaterial color={solidColor} roughness={0.18} metalness={0.96} />
              </mesh>
            ) : morphology === 'TURNINGS' ? (
              <mesh position={[0, 0.02, 0.01]} rotation={[0.2, 0.4, -0.3]}>
                <torusGeometry args={[0.032, 0.007, 6, 16, Math.PI * 1.8]} />
                <meshStandardMaterial color="#ea580c" roughness={0.22} metalness={0.98} />
              </mesh>
            ) : morphology === 'FILINGS' ? (
              <group position={[0, 0.02, 0.01]}>
                <mesh scale={[1.1, 0.5, 0.9]}>
                  <sphereGeometry args={[0.045, 12, 8]} />
                  <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.92} />
                </mesh>
                <mesh position={[0.01, 0.01, 0]}>
                  <cylinderGeometry args={[0.006, 0.006, 0.04, 6]} />
                  <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.92} />
                </mesh>
              </group>
            ) : morphology === 'GRANULES' ? (
              <mesh position={[0, 0.02, 0.01]}>
                <dodecahedronGeometry args={[0.036, 0]} />
                <meshStandardMaterial color={solidColor} roughness={0.4} metalness={0.88} />
              </mesh>
            ) : morphology === 'CHIPS' ? (
              <mesh position={[0, 0.02, 0.01]}>
                <dodecahedronGeometry args={[0.038, 0]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.82} metalness={0.02} />
              </mesh>
            ) : morphology === 'CUBIC_CRYSTAL' ? (
              <group position={[0, 0.02, 0.01]}>
                <mesh position={[-0.012, 0, 0]}>
                  <boxGeometry args={[0.026, 0.026, 0.026]} />
                  <meshStandardMaterial color={solidColor} roughness={0.2} metalness={0.1} />
                </mesh>
                <mesh position={[0.014, 0.01, 0]}>
                  <boxGeometry args={[0.022, 0.022, 0.022]} />
                  <meshStandardMaterial color={solidColor} roughness={0.2} metalness={0.1} />
                </mesh>
              </group>
            ) : morphology === 'PRISMATIC_CRYSTAL' ? (
              <mesh position={[0, 0.02, 0.01]} rotation={[0, 0, Math.PI / 4]}>
                <cylinderGeometry args={[0.008, 0.008, 0.065, 6]} />
                <meshStandardMaterial color="#581c87" roughness={0.12} metalness={0.65} />
              </mesh>
            ) : morphology === 'TABULAR_CRYSTAL' ? (
              <mesh position={[0, 0.02, 0.01]}>
                <boxGeometry args={[0.045, 0.012, 0.038]} />
                <meshStandardMaterial color="#ea580c" roughness={0.18} metalness={0.35} />
              </mesh>
            ) : morphology === 'HYDRATE_CRYSTAL' ? (
              <mesh position={[0, 0.02, 0.01]}>
                <octahedronGeometry args={[0.035, 0]} />
                <meshStandardMaterial color={solidColor} roughness={0.15} metalness={0.12} />
              </mesh>
            ) : morphology === 'LUSTROUS_PLATES' ? (
              <mesh position={[0, 0.02, 0.01]}>
                <boxGeometry args={[0.045, 0.012, 0.034]} />
                <meshStandardMaterial color="#3b0764" roughness={0.18} metalness={0.75} />
              </mesh>
            ) : morphology === 'PELLET' ? (
              <mesh position={[0, 0.02, 0.01]}>
                <boxGeometry args={[0.038, 0.032, 0.038]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.9} />
              </mesh>
            ) : (
              // Fine powder mound
              <group>
                <mesh scale={[1.1, 0.6, 1.0]}>
                  <sphereGeometry args={[0.065, 12, 8]} />
                  <meshStandardMaterial color={solidColor} roughness={0.96} metalness={0.02} />
                </mesh>
                <mesh position={[-0.015, 0.02, 0.01]}>
                  <dodecahedronGeometry args={[0.016, 0]} />
                  <meshStandardMaterial color={solidColor} roughness={0.96} metalness={0.02} />
                </mesh>
              </group>
            )}
          </group>
        )}
      </group>

    </group>
  );
});
