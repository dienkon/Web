import { createPlug } from './labGlassGeometry';
import { vesselBodyTransform } from '../../science/vesselScale';
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore, getChemical } from '../../store/useAppStore';
import type { GasTubeConnection, VesselState } from '../../types/chemistry';
import { LAB_PHYSICS } from '../../engine/interactionEngine';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { liquidGeometry } from '../../science/vesselDimensions';
import { vesselLocalToWorld, vesselWorldDimensions } from '../../science/vesselScale';

const TUBE_WISP_COUNT = 12;
const BUBBLE_COUNT = 22;

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();

function cylinderBodyColor(formula?: string): string {
  switch (formula) {
    case 'CO2': return '#475569';
    case 'O2': return '#0284c7';
    case 'H2': return '#dc2626';
    case 'Cl2 (g)': return '#65a30d';
    case 'NO2': return '#c2410c';
    case 'NH3 (g)': return '#0891b2';
    case 'SO2': return '#d97706';
    case 'H2S': return '#a16207';
    case 'HCl (g)': return '#4f46e5';
    case 'CH4':
    case 'C2H2':
    case 'C2H4': return '#b91c1c';
    default: return '#334155';
  }
}

function vesselRimWorldY(v: VesselState): number {
  const dims = vesselWorldDimensions(v);
  return v.position[1] + dims.topY;
}


function vesselNozzleWorldY(v: VesselState, molarMass: number): { tipY: number; liquidTopY: number; submerged: boolean } {
  const geom = liquidGeometry(v.type);
  const floorWorldY = vesselLocalToWorld(v, [0, geom.floorY, 0])[1];
  const rimWorldY = vesselRimWorldY(v);
  const liquidTopY = vesselLocalToWorld(v, [0, vesselLiquidSurfaceY(v), 0])[1];
  if (v.volume_ml > 0.5) {
    const tipY = Math.max(floorWorldY + 0.08, Math.min(liquidTopY - 0.12, floorWorldY + (liquidTopY - floorWorldY) * 0.28));
    return { tipY, liquidTopY, submerged: true };
  }
  // Dry gas collection: heavy gas (d > 1, M > 29) sinks -> tube near bottom; light gas -> near upper mouth
  const heavy = molarMass >= 29;
  const span = Math.max(0.25, rimWorldY - floorWorldY);
  const tipY = heavy ? floorWorldY + 0.14 : floorWorldY + span * 0.72;
  return { tipY, liquidTopY: floorWorldY + span * 0.86, submerged: false };
}

interface SingleGasTubeProps {
  tube: GasTubeConnection;
  index: number;
}

const SingleGasTube = React.memo(function SingleGasTube({ tube, index }: SingleGasTubeProps) {
  const sourceVessel = useAppStore(state => (tube.sourceVesselId ? state.vessels[tube.sourceVesselId] : undefined));
  const targetVessel = useAppStore(state => state.vessels[tube.targetVesselId]);
  const toggleGasTubeValve = useAppStore(state => state.toggleGasTubeValve);

  const wispMeshRef = useRef<THREE.InstancedMesh>(null);
  const bubbleMeshRef = useRef<THREE.InstancedMesh>(null);
  const animPhaseRef = useRef(0);

  const gasFormula = tube.activeGasFormula || tube.cylinderGas || 'CO2';
  const gasChem = useMemo(() => getChemical(gasFormula), [gasFormula]);
  const gasColor = gasChem?.color || '#e2e8f0';
  const gasMolarMass = gasChem?.molarMass ?? 44;

  // Compute anchor world points
  const quantizedTargetVol = Math.round((targetVessel?.volume_ml ?? 0) / 10);
  const layout = useMemo(() => {
    if (!targetVessel) return null;
    const tx = targetVessel.position[0];
    const tz = targetVessel.position[2];
    const targetRimY = vesselRimWorldY(targetVessel);
    const { tipY, liquidTopY, submerged } = vesselNozzleWorldY(targetVessel, gasMolarMass);

    if (tube.sourceKind === 'vessel') {
      if (!sourceVessel) return null;
      const sx = sourceVessel.position[0];
      const sz = sourceVessel.position[2];
      const sourceRimY = vesselRimWorldY(sourceVessel);
      const archY = Math.max(sourceRimY, targetRimY) + 1.05 + (index % 3) * 0.18;
      const midX = (sx + tx) * 0.5;
      const midZ = (sz + tz) * 0.5;

      const pts = [
        new THREE.Vector3(sx, sourceRimY - 0.04, sz),
        new THREE.Vector3(sx, sourceRimY + 0.55, sz),
        new THREE.Vector3(THREE.MathUtils.lerp(sx, midX, 0.45), archY, THREE.MathUtils.lerp(sz, midZ, 0.45)),
        new THREE.Vector3(THREE.MathUtils.lerp(midX, tx, 0.55), archY, THREE.MathUtils.lerp(midZ, tz, 0.55)),
        new THREE.Vector3(tx + 0.08, targetRimY + 0.42, tz),
        new THREE.Vector3(tx + 0.04, tipY, tz),
      ];
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
      const apex = curve.getPointAt(0.48);
      return {
        curve,
        stopperPos: [sx, sourceRimY, sz] as [number, number, number],
        cylinderPos: null as [number, number, number] | null,
        valvePos: [apex.x, apex.y, apex.z] as [number, number, number],
        nozzlePos: [tx + 0.04, tipY, tz] as [number, number, number],
        liquidTopY,
        submerged,
      };
    }

    // Pressurized gas cylinder positioned neatly beside receiver vessel
    const sideSign = tx > 2.2 ? -1 : 1;
    const cylX = Math.max(-5.8, Math.min(5.8, tx + sideSign * (1.42 + (index % 2) * 0.42)));
    const cylZ = Math.max(-2.6, Math.min(3.1, tz - 0.35 + (index % 3) * 0.32));
    const cylBaseY = LAB_PHYSICS.TABLE_SURFACE_Y;
    const valveTopY = cylBaseY + 1.72;
    const archY = Math.max(valveTopY + 0.45, targetRimY + 0.88);

    const pts = [
      new THREE.Vector3(cylX, valveTopY, cylZ),
      new THREE.Vector3(cylX, valveTopY + 0.34, cylZ),
      new THREE.Vector3(THREE.MathUtils.lerp(cylX, tx, 0.45), archY, THREE.MathUtils.lerp(cylZ, tz, 0.45)),
      new THREE.Vector3(tx + 0.08, targetRimY + 0.38, tz),
      new THREE.Vector3(tx + 0.04, tipY, tz),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    return {
      curve,
      stopperPos: null as [number, number, number] | null,
      cylinderPos: [cylX, cylBaseY, cylZ] as [number, number, number],
      valvePos: [cylX, valveTopY + 0.08, cylZ] as [number, number, number],
      nozzlePos: [tx + 0.04, tipY, tz] as [number, number, number],
      liquidTopY,
      submerged,
    };
  }, [
    targetVessel?.position[0],
    targetVessel?.position[1],
    targetVessel?.position[2],
    quantizedTargetVol,
    targetVessel?.type,
    sourceVessel?.position[0],
    sourceVessel?.position[1],
    sourceVessel?.position[2],
    sourceVessel?.type, sourceVessel?.capacity_ml, targetVessel?.capacity_ml,
    tube.sourceKind,
    gasMolarMass,
    index,
  ]);

  const scale = sourceVessel ? vesselBodyTransform(sourceVessel).scale : 1;
  const plug = useMemo(() => sourceVessel ? createPlug(sourceVessel.type, .037 / scale) : null, [sourceVessel?.type, scale]);
  useEffect(() => () => plug?.dispose(), [plug]);
  const tubeGeometry = useMemo(() => {
    if (!layout) return null;
    return new THREE.TubeGeometry(layout.curve, 44, 0.036, 12, false);
  }, [layout]);

  useEffect(() => () => tubeGeometry?.dispose(), [tubeGeometry]);

  const isFlowingNow = tube.valveOpen && (
    (tube.sourceKind === 'cylinder' && (tube.cylinderRemaining_ml ?? 0) > 0.05)
    || (tube.sourceKind === 'vessel' && !!sourceVessel?.gasFlux &&
      (tube.collect ? !!sourceVessel.gasFlux.collectedFraction :
        Object.values(sourceVessel.gasFlux.escaped_mol_s).some(rate=>rate>0)))
  );

  // Zero-allocation animation of tube wisps & rising sparge bubbles
  useFrame((_, delta) => {
    if (!layout) return;
    const {isSimulationPaused,timeScale} = useAppStore.getState();
    const dt = isSimulationPaused ? 0 : Math.min(0.05, delta)*timeScale;
    const speedFactor = tube.sourceKind === 'cylinder' ? Math.max(0.45, tube.flowRate_ml_s / 14) : 0.95;
    if (isFlowingNow) {
      animPhaseRef.current = (animPhaseRef.current + dt * speedFactor) % 1000;
    }

    if (wispMeshRef.current) {
      wispMeshRef.current.visible = isFlowingNow;
      if (isFlowingNow) {
        for (let i = 0; i < TUBE_WISP_COUNT; i++) {
          const u = ((animPhaseRef.current * 0.55) + i / TUBE_WISP_COUNT) % 1;
          layout.curve.getPointAt(u, _pt);
          _dummy.position.copy(_pt);
          const s = 0.022 + Math.sin(u * Math.PI) * 0.012;
          _dummy.scale.set(s, s, s);
          _dummy.updateMatrix();
          wispMeshRef.current.setMatrixAt(i, _dummy.matrix);
        }
        wispMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    if (bubbleMeshRef.current) {
      bubbleMeshRef.current.visible = isFlowingNow && layout.submerged;
      if (bubbleMeshRef.current.visible) {
        const [nx, ny, nz] = layout.nozzlePos;
        const riseSpan = Math.max(0.18, layout.liquidTopY - ny);
        for (let i = 0; i < BUBBLE_COUNT; i++) {
          const u = ((animPhaseRef.current * 1.15) + i / BUBBLE_COUNT) % 1;
          const wobbleAngle = animPhaseRef.current * 4.5 + i * 1.7;
          const spread = (layout.submerged ? 0.08 : 0.14) * (0.3 + u * 0.85);
          _dummy.position.set(
            nx + Math.cos(wobbleAngle) * spread,
            ny + u * riseSpan,
            nz + Math.sin(wobbleAngle * 1.13) * spread,
          );
          const r = (layout.submerged ? 0.024 : 0.042) * (0.65 + (i % 3) * 0.25) * (1 - u * 0.25);
          _dummy.scale.set(r, r * 1.05, r);
          _dummy.updateMatrix();
          bubbleMeshRef.current.setMatrixAt(i, _dummy.matrix);
        }
        bubbleMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  if (!layout || !tubeGeometry || !targetVessel) return null;

  const tankColor = cylinderBodyColor(tube.cylinderGas);
  const remainingFrac = tube.cylinderCapacity_ml
    ? Math.max(0, Math.min(1, (tube.cylinderRemaining_ml ?? 0) / tube.cylinderCapacity_ml))
    : 1;

  return (
    <group name={`gas_delivery_tube_${tube.id}`}>
      {/* Borosilicate Glass Curved Delivery Tube */}
      <mesh geometry={tubeGeometry} castShadow>
        <meshPhysicalMaterial
          color="#e0f2fe"
          transparent
          opacity={0.56}
          roughness={0.08}
          metalness={0.05}
          clearcoat={0.8}
          depthWrite={false}
        />
      </mesh>

      {/* Tapered Rubber Stopper on Source Vessel (Vessel -> Vessel mode) */}
      {layout.stopperPos && plug && (
        <group position={layout.stopperPos}>
          <mesh castShadow geometry={plug} scale={scale}>
            <meshStandardMaterial color="#1e293b" roughness={0.85} metalness={0.05} />
          </mesh>
          {/* Brass gland ring */}
          <mesh position={[0, .094*scale, 0]} rotation={[Math.PI/2,0,0]}>
            <torusGeometry args={[.05,.012,8,24]} />
            <meshStandardMaterial color="#d97706" roughness={0.3} metalness={0.85} />
          </mesh>
        </group>
      )}

      {/* Interactive Inline Stopcock Valve (Vessel -> Vessel mode) */}
      {tube.sourceKind === 'vessel' && (
        <group
          position={layout.valvePos}
          onClick={(e) => {
            e.stopPropagation();
            toggleGasTubeValve(tube.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'default';
          }}
        >
          <mesh>
            <cylinderGeometry args={[0.072, 0.072, 0.14, 16]} />
            <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.09, 0]} rotation={[0, tube.valveOpen ? 0 : Math.PI / 2, 0]}>
            <boxGeometry args={[0.22, 0.045, 0.055]} />
            <meshStandardMaterial
              color={tube.valveOpen ? '#10b981' : '#ef4444'}
              emissive={tube.valveOpen ? '#059669' : '#b91c1c'}
              emissiveIntensity={0.35}
              roughness={0.35}
            />
          </mesh>
        </group>
      )}

      {/* Pressurized Steel Gas Cylinder (Cylinder -> Vessel mode) */}
      {layout.cylinderPos && (
        <group position={layout.cylinderPos}>
          {/* Steel cylinder tank body */}
          <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.26, 1.24, 24]} />
            <meshStandardMaterial color={tankColor} roughness={0.36} metalness={0.62} />
          </mesh>
          {/* Domed steel shoulder */}
          <mesh position={[0, 1.24, 0]} castShadow>
            <sphereGeometry args={[0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={tankColor} roughness={0.34} metalness={0.65} />
          </mesh>
          {/* Remaining gas capacity collar ring */}
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.268, 0.268, 0.075, 24]} />
            <meshStandardMaterial
              color={remainingFrac > 0.2 ? '#f8fafc' : '#f87171'}
              roughness={0.3}
              metalness={0.2}
            />
          </mesh>
          {/* Brass regulator & valve neck */}
          <mesh position={[0, 1.54, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.088, 0.22, 16]} />
            <meshStandardMaterial color="#ca8a04" roughness={0.28} metalness={0.86} />
          </mesh>
          {/* Pressure gauge dial */}
          <mesh position={[0.13, 1.56, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.25} metalness={0.3} />
          </mesh>
          {/* Clickable 3D Valve Handwheel (Green OPEN / Red CLOSED) */}
          <group
            position={[0, 1.72, 0]}
            onClick={(e) => {
              e.stopPropagation();
              toggleGasTubeValve(tube.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'default';
            }}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.13, 0.025, 10, 20]} />
              <meshStandardMaterial
                color={tube.valveOpen ? '#10b981' : '#ef4444'}
                emissive={tube.valveOpen ? '#059669' : '#991b1b'}
                emissiveIntensity={0.45}
                roughness={0.3}
                metalness={0.4}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* Animated Gas Flow Wisps Inside Curved Tube */}
      <instancedMesh ref={wispMeshRef} args={[undefined, undefined, TUBE_WISP_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color={gasColor} transparent opacity={0.62} depthWrite={false} />
      </instancedMesh>

      {/* Instanced Rising Sparge Micro-Bubbles at Submerged Delivery Nozzle */}
      <instancedMesh ref={bubbleMeshRef} args={[undefined, undefined, BUBBLE_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshPhysicalMaterial
          color={gasColor}
          transparent
          opacity={0.72}
          roughness={0.08}
          metalness={0.05}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
});

export const GasDeliveryTubeRenderer = React.memo(function GasDeliveryTubeRenderer() {
  const gasTubeIds = useAppStore(state => state.gasTubeIds);
  const gasTubes = useAppStore(state => state.gasTubes);

  if (gasTubeIds.length === 0) return null;

  return (
    <group name="gas_delivery_tubes_group">
      {gasTubeIds.map((id, idx) => {
        const tube = gasTubes[id];
        if (!tube) return null;
        return <SingleGasTube key={id} tube={tube} index={idx} />;
      })}
    </group>
  );
});
