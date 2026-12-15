import { VesselProbe } from './GasProbeModel';
import { bottleShell, bottleFill, bottleLabel, capMesh, closureDimensions, createPlug, crucibleCover, petriCover } from './labGlassGeometry';
import { FRAME_ORDER } from '../../simulation/core/frameOrder';
import { simulationFrameDt } from '../../core/clock';
import { FLASK_INVERSION_DURATION_S } from '../../science/stirring';
import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshPhysicalMaterial, MeshStandardMaterial, DoubleSide } from 'three';
import * as THREE from 'three';
import { useAppStore, getChemical } from '../../store/useAppStore';
import { labSound } from '../../utils/audio';
import { getReagentBottleLabelTexture, getVesselGraduationTexture, getSoftParticleTexture } from '../../vfx/textures';
import { useQualityStore } from '../../vfx/quality';
import { getGlassMaterials, getCeramicMaterials, createVesselLatheGeometry } from '../../vfx/materials/glass';
import { RealisticLiquid } from '../../vfx/materials/liquid';
import { Bubbles } from '../../vfx/particles';
import { PourController } from '../../pour/controller/PourController';
import { SolidContentsRenderer } from './SolidContentsRenderer';
import { VesselState } from '../../types/chemistry';
import { openRadialMenu } from '../../ui/RadialMenu';
import { separatedLayers } from '../../engine/funnelFlow';
import { vesselInterior, liquidLevelForVolume, contourRadius } from '../../science/vesselDimensions';
import { WallCondensateDroplets } from './WallCondensateDroplets';
import { WallCondensateHaze } from './WallCondensateHaze';
import { vesselContours } from '../../science/vesselContours';
import { VesselBodyScale } from './VesselBodyScale';
import { liquidOpacity } from '../../science/liquidOptics';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { RinsePoseMotion, rinseBottlePose } from '../../handling/instrumentRinseVisual';
import { washBottleSqueezeProblem } from '../../handling/washBottleSqueeze';
import { NOOP_RAYCAST } from '../../utils/raycast';

// Glassware material reference matching active high-tier physical glass
export const glassMaterial = getGlassMaterials('high').front as MeshPhysicalMaterial;


// Lightweight Standard material for background/decorative bottles on shelf
export const shelfGlassMaterial = new MeshStandardMaterial({
  color: '#e2e8f0',
  transparent: true,
  opacity: 0.6,
  roughness: 0.12,
  metalness: 0.15,
  side: DoubleSide
});

export const shelfLiquidMaterial = new MeshStandardMaterial({
  transparent: true,
  opacity: 0.85,
  roughness: 0.2
});

const EMPTY_DISSOLVING: Record<string, number> = {};

// The shared InteractiveStirringRod owns both tool and inspector stirring.


const _particleMatrix = new THREE.Matrix4();
const _particlePos = new THREE.Vector3();
const _particleQuat = new THREE.Quaternion();
const _particleScale = new THREE.Vector3();
const _particleEuler = new THREE.Euler();

// Authentic etched volumetric graduation scale decal (conforms to conical & cylindrical outer walls)
export const VesselGraduations = React.memo(function VesselGraduations({
  type,
  capacity_ml,
  radius,
  topRadius,
  bottomRadius,
  height,
  yOffset = 0,
}: {
  type: 'beaker' | 'flask' | 'test_tube' | 'cylinder';
  capacity_ml: number;
  radius: number;
  topRadius?: number;
  bottomRadius?: number;
  height: number;
  yOffset?: number;
}) {
  const gradTexture = useMemo(
    () => getVesselGraduationTexture(capacity_ml, type),
    [capacity_ml, type]
  );

  const [resolvedTopR, resolvedBottomR] = useMemo(() => {
    if (topRadius !== undefined && bottomRadius !== undefined) {
      return [topRadius + 0.004, bottomRadius + 0.004];
    }
    if (type === 'flask') {
      const outer = vesselContours('flask').outer;
      const rTop = contourRadius(outer, yOffset + height / 2);
      const rBot = contourRadius(outer, yOffset - height / 2);
      return [rTop + 0.005, rBot + 0.005];
    }
    return [radius + 0.003, radius + 0.003];
  }, [type, radius, topRadius, bottomRadius, height, yOffset]);

  return (
    <mesh position={[0, yOffset, 0]} renderOrder={4} raycast={NOOP_RAYCAST}>
      <cylinderGeometry
        args={[resolvedTopR, resolvedBottomR, height, 32, 1, true, -Math.PI * 0.45, Math.PI * 0.9]}
      />
      <meshBasicMaterial
        map={gradTexture}
        transparent
        opacity={0.85}
        side={DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
});

// Dissolving Solid Particles with InstancedMesh polyhedrals and zero GC
export const SolidParticles = React.memo(function SolidParticles({
  substance,
  color,
  radius = 0.7,
  baseY = -0.92,
  dissolveProgress = 0,
  isStirring = false,
}: {
  substance: string;
  color: string;
  radius?: number;
  baseY?: number;
  dissolveProgress?: number;
  isStirring?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 16;
  const isCubic = substance === 'NaCl';

  const particleData = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < substance.length; i++) {
      seed = (seed * 31 + substance.charCodeAt(i)) & 0xffffff;
    }
    const pseudoRandom = (offset: number) => {
      const x = Math.sin(seed + offset) * 10000;
      return x - Math.floor(x);
    };

    return Array.from({ length: count }).map((_, j) => {
      const angle = pseudoRandom(j * 5) * Math.PI * 2;
      const dist = Math.sqrt(pseudoRandom(j * 5 + 1)) * radius * 0.75;
      const yOffset = pseudoRandom(j * 5 + 2) * 0.06;
      const baseScale = 0.14 + pseudoRandom(j * 5 + 3) * 0.06;
      const rotX = pseudoRandom(j * 5 + 4) * Math.PI;
      const rotY = pseudoRandom(j * 5 + 5) * Math.PI;
      const rotZ = pseudoRandom(j * 5 + 6) * Math.PI;
      return {
        x: Math.cos(angle) * dist,
        y: yOffset,
        z: Math.sin(angle) * dist,
        baseScale,
        rotX,
        rotY,
        rotZ,
      };
    });
  }, [substance, radius]);

  const currentScale = Math.max(0, 1 - dissolveProgress);
  const lastStaticSigRef = useRef('');

  useFrame((state) => {
    if (!meshRef.current || currentScale <= 0.01) return;
    const mesh = meshRef.current;
    if (!isStirring) {
      const staticSig = `${currentScale.toFixed(3)}|${baseY.toFixed(3)}|${substance}|${radius.toFixed(3)}`;
      if (staticSig === lastStaticSigRef.current) return;
      lastStaticSigRef.current = staticSig;
    } else {
      lastStaticSigRef.current = '';
    }
    const stirRot = isStirring ? state.clock.elapsedTime * 4.5 : 0;

    for (let i = 0; i < count; i++) {
      const p = particleData[i];
      const s = p.baseScale * currentScale;

      _particlePos.set(
        Math.cos(stirRot) * p.x - Math.sin(stirRot) * p.z,
        baseY + p.y,
        Math.sin(stirRot) * p.x + Math.cos(stirRot) * p.z
      );
      _particleEuler.set(p.rotX, p.rotY + stirRot, p.rotZ);
      _particleQuat.setFromEuler(_particleEuler);
      _particleScale.set(s, s, s);

      _particleMatrix.compose(_particlePos, _particleQuat, _particleScale);
      mesh.setMatrixAt(i, _particleMatrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (currentScale <= 0.01) return null;

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} renderOrder={3} raycast={NOOP_RAYCAST}>
        {isCubic ? <boxGeometry args={[1, 1, 1]} /> : <icosahedronGeometry args={[1, 0]} />}
        <meshStandardMaterial color={color} roughness={0.65} metalness={0.15} />
      </instancedMesh>
    </group>
  );
});


export const GasParticles = React.memo(function GasParticles({ color = '#ffffff', isBubbles = false }: { color?: string, isBubbles?: boolean }) {
  if (isBubbles) {
    return <Bubbles liquidBottomY={-0.6} surfaceY={0.6} radius={0.55} color={color} active />;
  }
  // A decorative color cannot authorize chemical exhaust.
  return null;
});


// Selection & Magnetic Drop Target Indicator with high visual fidelity
export const VesselFloorRing = React.memo(function VesselFloorRing({ 
  isSelected, 
  isDropTarget, 
  isChemicalDrop,
  isNearestPourTarget 
}: { 
  isSelected: boolean; 
  isDropTarget: boolean; 
  isChemicalDrop?: boolean;
  isNearestPourTarget?: boolean;
}) {
  if (!isSelected && !isDropTarget && !isChemicalDrop && !isNearestPourTarget) return null;
  
  const ringColor = isNearestPourTarget 
    ? '#10b981' 
    : isChemicalDrop 
      ? '#06b6d4' 
      : isDropTarget 
        ? '#6366f1' 
        : '#3b82f6';

  return (
    <group position={[0, -1.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {/* Outer Pulse Ring */}
      <mesh raycast={NOOP_RAYCAST}>
        <ringGeometry args={[1.2, isNearestPourTarget ? 1.5 : (isChemicalDrop ? 1.45 : 1.35), 32]} />
        <meshBasicMaterial 
          color={ringColor} 
          side={DoubleSide} 
          transparent 
          opacity={isNearestPourTarget ? 0.95 : (isChemicalDrop ? 0.9 : 0.75)} 
        />
      </mesh>

      {/* Crosshair / Target reticle for nearest pour recipient */}
      {isNearestPourTarget && (
        <group>
          <mesh rotation={[0, 0, 0]} raycast={NOOP_RAYCAST}>
            <ringGeometry args={[1.52, 1.58, 32]} />
            <meshBasicMaterial color="#34d399" side={DoubleSide} transparent opacity={0.8} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]} raycast={NOOP_RAYCAST}>
            <ringGeometry args={[1.65, 1.72, 4]} />
            <meshBasicMaterial color="#10b981" side={DoubleSide} transparent opacity={0.6} />
          </mesh>
        </group>
      )}

      {/* Selected Vessel Corner Accents */}
      {isSelected && !isNearestPourTarget && (
        <mesh rotation={[0, 0, Math.PI / 4]} raycast={NOOP_RAYCAST}>
          <ringGeometry args={[1.4, 1.46, 4]} />
          <meshBasicMaterial color="#60a5fa" side={DoubleSide} transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  );
});

export interface BottleProps {
  position: [number, number, number];
  color?: string;
  formula?: string;
  name?: string;
  hazard?: 'toxic' | 'corrosive' | 'flammable' | 'oxidizer' | 'safe';
  isAmber?: boolean;
}

// Background reagent shelf bottles with authentic GHS labels and glass material
export const Bottle = React.memo(function Bottle({
  position,
  color = '#ffffff',
  formula = 'Reagent',
  name = 'Chemical Reagent',
  hazard = 'safe',
  isAmber = false,
}: BottleProps) {
  const labelMap = useMemo(
    () => getReagentBottleLabelTexture(name, formula, hazard),
    [name, formula, hazard]
  );

  const glassColor = isAmber ? '#92400e' : '#f8fafc';

  return (
    <group position={position}>
      <mesh raycast={NOOP_RAYCAST}>
        <primitive object={bottleShell} attach="geometry" dispose={null} />
        <meshPhysicalMaterial color={glassColor} roughness={isAmber ? .14 : .06}
          clearcoat={1} clearcoatRoughness={.04} envMapIntensity={1.6}
          transparent opacity={isAmber ? .56 : .23} depthWrite={false} />
      </mesh>
      <mesh position={[0,.814,0]} scale={[.174,.22,.174]} raycast={NOOP_RAYCAST}>
        <primitive object={capMesh} attach="geometry" dispose={null} />
        <meshStandardMaterial color={isAmber ? '#862f25' : '#194675'} roughness={.45} />
      </mesh>
      <mesh raycast={NOOP_RAYCAST}>
        <primitive object={bottleFill} attach="geometry" dispose={null} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={liquidOpacity(color, 0)}
          roughness={0.2}
          metalness={0.05}
        />
      </mesh>

      {/* Authentic Printed Chemical Label */}
      <mesh position={[0,-.05,0]} raycast={NOOP_RAYCAST}>
        <primitive object={bottleLabel} attach="geometry" dispose={null} />
        <meshStandardMaterial map={labelMap} transparent roughness={0.4} />
      </mesh>

    </group>
  );
});


const _vesselLiquidTargetColor = new THREE.Color();

// HIGH-FIDELITY LIQUID RENDERER WITH MENISCUS, FLUID LERP, AND REFRACTION
export const VesselLiquid = React.memo(function VesselLiquid({
  vesselId,
  baseY,
  maxHeight,
  radiusBottom,
  radiusTop = radiusBottom,
  isConical = false,
}: {
  vesselId: string;
  baseY: number;
  maxHeight: number;
  radiusBottom: number;
  radiusTop?: number;
  isConical?: boolean;
}) {
  const targetVolume = useAppStore(state => state.vessels[vesselId]?.volume ?? 0);
  const targetColor = useAppStore(state => state.vessels[vesselId]?.liquidColor || '#38bdf8');
  const isStirring = useAppStore(state => state.stirringVesselId === vesselId);
  const timeScale = useAppStore(state => state.timeScale);

  const groupRef = useRef<THREE.Group>(null);
  const cylinderRef = useRef<THREE.Mesh>(null);
  const meniscusRef = useRef<THREE.Mesh>(null);
  const meniscusMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const liquidMaterialRef = useRef<THREE.MeshStandardMaterial>(null);

  const currentVolume = useRef(targetVolume);
  const currentColor = useRef(new THREE.Color(targetColor));

  useFrame((state, delta) => {
    const volDiff = Math.abs(currentVolume.current - targetVolume);
    _vesselLiquidTargetColor.set(targetColor);
    const colDiff = Math.abs(currentColor.current.r - _vesselLiquidTargetColor.r) +
      Math.abs(currentColor.current.g - _vesselLiquidTargetColor.g) +
      Math.abs(currentColor.current.b - _vesselLiquidTargetColor.b);

    const dt = simulationFrameDt(delta, useAppStore.getState());

    if (volDiff > 0.002) {
      currentVolume.current = THREE.MathUtils.lerp(currentVolume.current, targetVolume, 1 - Math.exp(-dt * 5.0));
    } else {
      currentVolume.current = targetVolume;
    }

    if (colDiff > 0.002) {
      currentColor.current.lerp(_vesselLiquidTargetColor, 1 - Math.exp(-dt * 5.0));
    }

    const v = currentVolume.current;
    if (groupRef.current) {
      if (v > 0.005) {
        groupRef.current.visible = true;
        const h = Math.max(0.02, v * maxHeight);
        
        if (cylinderRef.current) {
          cylinderRef.current.scale.set(1, h, 1);
          cylinderRef.current.position.set(0, baseY + h / 2, 0);
        }

        if (meniscusRef.current) {
          meniscusRef.current.position.set(0, baseY + h, 0);
          if (isStirring) {
            meniscusRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 14) * 0.04;
          }
          if (isConical) {
            const currentR = radiusBottom - (radiusBottom - radiusTop) * v;
            meniscusRef.current.scale.set(currentR / radiusBottom, currentR / radiusBottom, 1);
          }
        }

        if (liquidMaterialRef.current) {
          liquidMaterialRef.current.color.copy(currentColor.current);
        }
        if (meniscusMaterialRef.current) {
          meniscusMaterialRef.current.color.copy(currentColor.current);
        }
      } else {
        groupRef.current.visible = false;
      }
    }
  });

  return (
    <group ref={groupRef} visible={targetVolume > 0.005}>
      {/* Liquid Column Body */}
      <mesh ref={cylinderRef} renderOrder={2} raycast={NOOP_RAYCAST}>
        <cylinderGeometry args={[radiusTop, radiusBottom, 1, 32]} />
        <meshStandardMaterial
          ref={liquidMaterialRef}
          color={targetColor}
          transparent
          opacity={0.88}
          roughness={0.12}
          metalness={0.06}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Meniscus Top Surface Disc */}
      <mesh ref={meniscusRef} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} raycast={NOOP_RAYCAST}>
        <circleGeometry args={[radiusBottom * 0.99, 32]} />
        <meshStandardMaterial
          ref={meniscusMaterialRef}
          color={targetColor}
          transparent
          opacity={0.92}
          roughness={0.08}
          metalness={0.1}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
});

function LayeredVesselLiquid({
  vessel,
  vesselId,
  vesselType,
  defaultCapacity_ml,
}: {
  vessel: VesselState;
  vesselId: string;
  vesselType: VesselState['type'];
  defaultCapacity_ml: number;
}) {
  const cap = vessel.capacity_ml || defaultCapacity_ml;
  if ((vessel.immiscibleOrganicVolume_ml ?? 0) <= 0) {
    return <RealisticLiquid vesselId={vesselId} vesselType={vesselType} capacity_ml={cap} />;
  }
  const layers = separatedLayers(vessel);
  const lowerColor = layers.lower === 'organic' ? vessel.immiscibleOrganicColor : vessel.liquidColor;
  const upperColor = layers.lower === 'organic' ? vessel.liquidColor : vessel.immiscibleOrganicColor;
  return (
    <>
      <RealisticLiquid
        vesselId={vesselId}
        vesselType={vesselType}
        volumeOverride_ml={layers.lowerVolume_ml}
        colorOverride={lowerColor}
        capacity_ml={cap}
      />
      {layers.upperVolume_ml > 0 && (
        <RealisticLiquid
          vesselId={vesselId}
          vesselType={vesselType}
          volumeOverride_ml={layers.lowerVolume_ml + layers.upperVolume_ml}
          bottomVolume_ml={layers.lowerVolume_ml}
          colorOverride={upperColor || '#f8fafc'}
          capacity_ml={cap}
        />
      )}
    </>
  );
}

// BEAKER (Standard 100mL or 250mL)
export const Beaker = React.memo(function Beaker({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const nearestPourTargetId = useAppStore(state => state.nearestPourTargetId);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const isStirring = useAppStore(state => state.stirringVesselId === id);
  const dissolvingMap = useAppStore(state => state.dissolvingSubstances[id]);
  const dissolving = dissolvingMap || EMPTY_DISSOLVING;

  const setSelectedVesselId = useAppStore(state => state.setSelectedVesselId);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('beaker', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    // Auto-return upright if not actively hovered or selected
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]} 
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => { 
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget} 
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* 1. Back Glass Inner Surface */}
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* 2. Physics-based Sloshing Liquid with Meniscus & Caustics */}
          <LayeredVesselLiquid vessel={vessel} vesselId={id} vesselType="beaker" defaultCapacity_ml={250} />

          {/* 3. Authentic Printed Graduation Decal */}
          <VesselGraduations type="beaker" capacity_ml={vessel.capacity_ml || 250} radius={1.0} height={1.7} yOffset={0} />

          {/* 4. Front Glass Outer Surface (renderOrder 6 - crystal-clear without dark self-shadowing) */}
          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Realistic 3D Solid Contents: Powder Mounds, Metal Chunks, Crystal Facets */}
          <SolidContentsRenderer vesselId={id} radius={0.82} baseY={-0.95} />

          {/* Stirring Glass Rod Effect */}


          {/* Dynamic Falling Precipitate Particles (e.g. Golden Rain PbI2, BaSO4, AgCl, Cu(OH)2, Fe(OH)3, CaCO3, Cu) */}
          {/* Suspended particles are owned by the single physical renderer. */}

          {/* Precipitate Mound / Sediment Bed Layer */}
          {/* Sediment height and color come from the finite mass simulation. */}

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.96}
            fogHeight={1.1}
            fogY={0.4}
            stainRadius={0.95}
            stainBaseY={-0.95}
            stainHeightRange={1.8}
            fumeY={1.1}
            surgeRadius={0.65}
            surgeY={-0.3}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});


// ERLENMEYER FLASK (Conical Flask)
export const Flask = React.memo(function Flask({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const nearestPourTargetId = useAppStore(state => state.nearestPourTargetId);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const isStirring = useAppStore(state => state.stirringVesselId === id);
  const dissolvingMap = useAppStore(state => state.dissolvingSubstances[id]);
  const dissolving = dissolvingMap || EMPTY_DISSOLVING;

  const setSelectedVesselId = useAppStore(state => state.setSelectedVesselId);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('flask', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => { 
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget}
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* 1. Back Glass Inner Surface */}
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* 2. Physics-based Sloshing Liquid with Meniscus & Absorption */}
          <LayeredVesselLiquid vessel={vessel} vesselId={id} vesselType="flask" defaultCapacity_ml={250} />

          {/* 3. Authentic Printed Graduation Decal (tapered frustum hugging Erlenmeyer cone) */}
          <VesselGraduations type="flask" capacity_ml={vessel.capacity_ml || 250} radius={1.22} height={1.32} yOffset={-0.24} />

          {/* 4. Front Glass Outer Surface (renderOrder 6 - crystal-clear without dark self-shadowing) */}
          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Realistic 3D Solid Contents: Powder Mounds, Metal Chunks, Crystal Facets */}
          <SolidContentsRenderer vesselId={id} radius={0.92} baseY={-0.96} />

          {/* Stirring Glass Rod */}


          {/* Dynamic Falling Precipitate Particles (e.g. Golden Rain PbI2, BaSO4, AgCl, Cu(OH)2) */}
          {/* Suspended particles are owned by the single physical renderer. */}

          {/* Precipitate Mound / Sediment Bed Layer */}
          {/* Sediment height and color come from the finite mass simulation. */}

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.42}
            fogHeight={1.2}
            fogY={0.6}
            stainRadius={0.9}
            stainBaseY={-0.95}
            stainHeightRange={1.6}
            fumeY={1.5}
            surgeRadius={0.5}
            surgeY={-0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});


// TEST TUBE WITH SUPPORT STAND
export const TestTube = React.memo(function TestTube({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const nearestPourTargetId = useAppStore(state => state.nearestPourTargetId);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const isStirring = useAppStore(state => state.stirringVesselId === id);
  const dissolvingMap = useAppStore(state => state.dissolvingSubstances[id]);
  const dissolving = dissolvingMap || EMPTY_DISSOLVING;

  const setSelectedVesselId = useAppStore(state => state.setSelectedVesselId);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('test_tube', 28), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget}
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* Wooden / Acrylic Mini Rack */}
          <mesh position={[0, -0.965, 0]}>
            <boxGeometry args={[1.0, 0.15, 0.8]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.8]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>

          {/* 1. Back Glass Inner Surface */}
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* 2. Physics-based Sloshing Liquid with Meniscus & Absorption */}
          <LayeredVesselLiquid vessel={vessel} vesselId={id} vesselType="test_tube" defaultCapacity_ml={50} />

          {/* 3. Authentic Printed Graduation Decal */}
          <VesselGraduations type="test_tube" capacity_ml={vessel.capacity_ml || 50} radius={0.22} height={1.6} yOffset={0.2} />

          {/* 4. Front Glass Outer Surface (renderOrder 6 - crystal-clear without dark self-shadowing) */}
          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Realistic 3D Solid Contents: Powder Mounds, Metal Chunks, Crystal Facets */}
          <SolidContentsRenderer vesselId={id} radius={0.16} baseY={-0.58} />

          {/* Stirring Glass Rod */}


          {/* Dynamic Falling Precipitate Particles */}
          {/* Suspended particles are owned by the single physical renderer. */}

          {/* Precipitate */}
          {/* Sediment height and color come from the finite mass simulation. */}

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.20}
            fogHeight={0.8}
            fogY={0.5}
            stainRadius={0.22}
            stainBaseY={-0.6}
            stainHeightRange={1.6}
            fumeY={1.1}
            surgeRadius={0.18}
            surgeY={-0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// GRADUATED CYLINDER (With volumetric gradations)
export const GraduatedCylinder = React.memo(function GraduatedCylinder({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const nearestPourTargetId = useAppStore(state => state.nearestPourTargetId);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const isStirring = useAppStore(state => state.stirringVesselId === id);
  const dissolvingMap = useAppStore(state => state.dissolvingSubstances[id]);
  const dissolving = dissolvingMap || EMPTY_DISSOLVING;

  const setSelectedVesselId = useAppStore(state => state.setSelectedVesselId);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('cylinder', 32), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget}
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* Hexagonal Base */}
          <mesh position={[0, -0.965, 0]}>
            <cylinderGeometry args={[0.65, 0.75, 0.15, 6]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} />
          </mesh>

          {/* 1. Back Glass Inner Surface */}
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* 2. Physics-based Sloshing Liquid with Meniscus & Absorption */}
          <RealisticLiquid vesselId={id} vesselType="cylinder" capacity_ml={vessel.capacity_ml || 100} />

          {/* 3. Authentic Printed Graduation Decal */}
          <VesselGraduations type="cylinder" capacity_ml={vessel.capacity_ml || 100} radius={0.352} height={2.4} yOffset={0.3} />

          {/* 4. Front Glass Outer Surface (renderOrder 6 - crystal-clear without dark self-shadowing) */}
          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Laboratory Stirring Rod when active */}


          {/* Solid Reactant / Precipitate Particles */}
          {/* Suspended particles are owned by the single physical renderer. */}

          {/* Realistic 3D Solid Contents: Powder Mounds, Metal Chunks, Crystal Facets */}
          <SolidContentsRenderer vesselId={id} radius={0.24} baseY={-0.92} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.34}
            fogHeight={1.2}
            fogY={1.2}
            stainRadius={0.35}
            stainBaseY={-0.87}
            stainHeightRange={2.4}
            fumeY={1.6}
            surgeRadius={0.32}
            surgeY={0.0}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// WATCH GLASS (Shallow glass dish for observing crystallization / evaporation)
export const WatchGlass = React.memo(function WatchGlass({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('watch_glass', 32), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => { 
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget} 
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* 1. Back Glass Inner Surface */}
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* 2. Thin Liquid Pool */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="watch_glass" 
            capacity_ml={vessel.capacity_ml || 40} 
          />

          {/* 3. Front Glass Outer Surface */}
          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* 4. Precipitate & Solid crystals */}
          {/* Suspended particles are owned by the single physical renderer. */}

          <SolidContentsRenderer vesselId={id} radius={0.75} baseY={-0.14} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.7}
            fogHeight={0.3}
            fogY={0.2}
            stainRadius={0.8}
            stainBaseY={-0.12}
            stainHeightRange={0.2}
            fumeY={0.4}
            surgeRadius={0.4}
            surgeY={-0.05}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// EVAPORATING DISH (Glazed porcelain basin with pouring spout for heating/evaporating)
export const EvaporatingDish = React.memo(function EvaporatingDish({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const isStirring = useAppStore(state => state.stirringVesselId === id);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const ceramicMats = useMemo(() => getCeramicMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('evaporating_dish', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => { 
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget} 
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* Porcelain Glazed Body */}
          <mesh geometry={latheGeom.outer} material={ceramicMats.front} renderOrder={2} castShadow receiveShadow />

          {/* Liquid Contents */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="evaporating_dish" 
            capacity_ml={vessel.capacity_ml || 100} 
          />

          {/* Stirring Rod if active */}


          {/* Precipitate & Solid Residue / Crystals */}
          {/* Suspended particles are owned by the single physical renderer. */}

          <SolidContentsRenderer vesselId={id} radius={0.75} baseY={-0.38} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.7}
            fogHeight={0.5}
            fogY={0.3}
            stainRadius={0.75}
            stainBaseY={-0.38}
            stainHeightRange={0.65}
            fumeY={0.6}
            surgeRadius={0.45}
            surgeY={-0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// PORCELAIN CRUCIBLE (High-temperature ceramic cup with porcelain lid)
export const Crucible = React.memo(function Crucible({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const ceramicMats = useMemo(() => getCeramicMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('crucible', 32), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => { 
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget} 
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* Porcelain Crucible Body */}
          <mesh geometry={latheGeom.outer} material={ceramicMats.front} renderOrder={2} castShadow receiveShadow />

          {/* Porcelain Lid (resting on top rim, slightly ajar for air/gas escape) */}
          <mesh position={vessel.isSealed ? [0,.522,0] : [.065,.58,0]} rotation={[0,0,vessel.isSealed ? 0 : .078]} material={ceramicMats.front} castShadow>
            <primitive object={crucibleCover} attach="geometry" dispose={null} />
          </mesh>

          {/* Liquid or Molten Flux */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="crucible" 
            capacity_ml={vessel.capacity_ml || 50} 
          />

          {/* Solid Contents (salts, metals, oxides) */}
          <SolidContentsRenderer vesselId={id} radius={0.45} baseY={-0.55} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.45}
            fogHeight={0.6}
            fogY={0.4}
            stainRadius={0.48}
            stainBaseY={-0.55}
            stainHeightRange={0.9}
            fumeY={0.7}
            surgeRadius={0.35}
            surgeY={-0.3}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// PETRI DISH (Flat shallow circular glass culture / crystallization dish)
export const PetriDish = React.memo(function PetriDish({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('petri_dish', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { 
        e.stopPropagation(); 
        openVesselInfo(id); 
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (e.nativeEvent) e.nativeEvent.preventDefault();
        openRadialMenu(e.clientX, e.clientY, id);
      }}
      onPointerDown={(e) => { 
        e.stopPropagation();
        openVesselInfo(id);
        if (moveMode && !vessel.isLocked) {
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredVesselId(id);
        document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer');
      }}
      onPointerOut={() => {
        setHoveredVesselId(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing 
        isSelected={isSelected} 
        isDropTarget={isDropTarget} 
        isChemicalDrop={isChemicalDrop}
        isNearestPourTarget={isNearestPourTarget} 
      />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* 1. Back Glass Inner Surface */}
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* 2. Liquid Layer */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="petri_dish" 
            capacity_ml={vessel.capacity_ml || 60} 
          />

          {/* 3. Front Glass Outer Surface */}
          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* 4. Glass Petri Dish Lid (offset to show dish interior) */}
          <mesh position={vessel.isSealed ? [0,.223,0] : [.38,.361,.13]} material={glassMats.front} renderOrder={7}>
            <primitive object={petriCover} attach="geometry" dispose={null} />
          </mesh>

          {/* Precipitate & Solid crystals */}
          {/* Suspended particles are owned by the single physical renderer. */}

          <SolidContentsRenderer vesselId={id} radius={0.85} baseY={-0.18} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.85}
            fogHeight={0.4}
            fogY={0.2}
            stainRadius={0.9}
            stainBaseY={-0.18}
            stainHeightRange={0.3}
            fumeY={0.4}
            surgeRadius={0.45}
            surgeY={-0.1}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// Re-export interactive instruments
export { InteractiveBuretteApparatus as BuretteApparatus } from './interactions/InteractiveBuretteApparatus';
export { InteractiveDigitalBalance as DigitalBalance } from './interactions/InteractiveDigitalBalance';

// BUNSEN BURNER (Interactive Heating Element)
export const BunsenBurner = React.memo(function BunsenBurner({ id, position, isOn }: { id: string, position: [number, number, number], isOn: boolean }) {
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const moveMode = useAppStore(state => state.moveMode);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const toggleBurner = useAppStore(state => state.toggleBurner);
  
  const renderPos = isDragging ? [position[0], position[1] + 0.4, position[2]] as [number, number, number] : position;

  return (
    <group 
      position={renderPos}
      onDoubleClick={(e) => { e.stopPropagation(); toggleBurner(id); }}
      onPointerDown={(e) => {
        if (moveMode) {
          e.stopPropagation();
          setDraggingVesselId(id);
        }
      }}
      onPointerOver={() => document.body.style.cursor = moveMode ? 'grab' : 'pointer'}
      onPointerOut={() => document.body.style.cursor = 'auto'}
    >
      {/* Cast Heavy Base */}
      <mesh position={[0, -0.1, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.5, 0.65, 0.2, 32]} />
        <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.6} />
      </mesh>
      {/* Burner Barrel Tube */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 1.0, 16]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* Tripod Stand */}
      <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.65, 0.05, 16, 32]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} metalness={0.5} />
      </mesh>
      <mesh position={[-0.55, 0.5, -0.3]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.4, 8]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.55, 0.5, -0.3]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.4, 8]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0, 0.5, 0.55]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.4, 8]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      
      {/* Flame Simulation with Dynamic Light */}
      {isOn && (
        <group position={[0, 1.2, 0]}>
          <mesh position={[0, 0.1, 0]}>
            <coneGeometry args={[0.22, 0.7, 16]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <coneGeometry args={[0.12, 0.35, 16]} />
            <meshBasicMaterial color="#93c5fd" transparent opacity={0.9} />
          </mesh>
          <pointLight position={[0, 0.3, 0]} color="#60a5fa" intensity={2.0} distance={4} />
        </group>
      )}
    </group>
  );
});

// REALISTIC PHYSICAL PHENOMENA VISUAL COMPONENTS

// Broken-vessel debris is rendered once, in the world-space ShardsRenderer pool.

// 2. Headspace Condensation Fogging Mist (for warm/boiling vessels T > 55°C)
export interface CondensationFogProps {
  wallSide?: 'inner' | 'outer';
  vessel?: VesselState;
  radius?: number;
  height?: number;
  yOffset?: number;
  intensity?: number;
}

export const CondensationFog = React.memo(function CondensationFog({
  wallSide = 'inner',
  vessel,
  radius = 0.35,
  height = 0.8,
  yOffset = 0.6,
  intensity = 0.7
}: CondensationFogProps) {
  const visualStore = useVesselVisualStore();
  const meshRef = useRef<THREE.Mesh>(null);

  // Compute exact headspace bounds and inner contour profile
  const bounds = useMemo(() => {
    if (vessel) {
      const interior = vesselInterior(vessel.type);
      const liquidY = liquidLevelForVolume(vessel.type, vessel.volume_ml, vessel.capacity_ml || 250);
      // Strictly above liquid surface (+0.025) so it never clips into or intersects the water surface!
      const bottomY = wallSide === 'outer' ? interior.floorY + 0.025 : Math.max(interior.floorY, liquidY + 0.025);
      // Below rim (-0.035) so it stays neatly inside the vessel mouth
      const topY = wallSide === 'outer' ? liquidY - 0.025 : interior.topY - 0.035;
      const h = topY - bottomY;
      if (h < 0.04) return null; // Insufficient headspace for condensation
      return { bottomY, topY, height: h, type: vessel.type, interior };
    }
    const bottomY = yOffset - height / 2;
    const topY = yOffset + height / 2;
    return { bottomY, topY, height, type: null, interior: null };
  }, [wallSide, vessel?.type, vessel ? Math.round(vessel.volume_ml * 2) / 2 : null, vessel?.capacity_ml, radius, height, yOffset]);

  // Construct lathe geometry that conforms strictly to the vessel's inner glass wall contour
  const geometry = useMemo(() => {
    if (!bounds) return null;
    const { bottomY, topY, interior } = bounds;
    const pts: THREE.Vector2[] = [];
    const SAMPLES = 20;

    if (interior) {
      // Inset by 0.005 units: strictly inside inner glass wall, eliminating any z-fighting or exterior wall penetration!
      for (let i = 0; i <= SAMPLES; i++) {
        const y = bottomY + (topY - bottomY) * (i / SAMPLES);
        const contour = wallSide === 'outer' ? vesselContours(bounds.type!).outer : interior.points;
        const r = Math.max(0.02, contourRadius(contour, y) + (wallSide === 'outer' ? 0.005 : -0.005));
        pts.push(new THREE.Vector2(r, y));
      }
    } else {
      // Standalone fallback cylinder
      const r = Math.max(0.02, radius * 0.98);
      for (let i = 0; i <= SAMPLES; i++) {
        const y = bottomY + (topY - bottomY) * (i / SAMPLES);
        pts.push(new THREE.Vector2(r, y));
      }
    }

    return new THREE.LatheGeometry(pts, 36);
  }, [bounds, radius, wallSide]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  // Stable uniforms ref: updated every frame without recompiling the shader!
  const uniforms = useMemo(() => ({
    uBottomY: { value: bounds?.bottomY ?? 0.0 },
    uTopY: { value: bounds?.topY ?? 1.0 },
    uFogIntensity: { value: intensity },
    uTime: { value: 0.0 },
  }), []);

  // Update dynamic uniforms on each frame without material re-creation
  useFrame((state, delta) => {
    const simulation = visualStore.getState();
    if (!simulation.isSimulationPaused) uniforms.uTime.value += simulationFrameDt(delta, simulation);
    uniforms.uFogIntensity.value = intensity;
    if (bounds) {
      uniforms.uBottomY.value = bounds.bottomY;
      uniforms.uTopY.value = bounds.topY;
    }
  });

  const fogMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.85,
      metalness: 0.02,
      transparent: true,
      opacity: Math.min(0.38, Math.max(0.06, intensity * 0.35)),
      depthWrite: false,
      side: DoubleSide,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBottomY = uniforms.uBottomY;
      shader.uniforms.uTopY = uniforms.uTopY;
      shader.uniforms.uFogIntensity = uniforms.uFogIntensity;
      shader.uniforms.uTime = uniforms.uTime;

      shader.vertexShader = `
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        ${shader.vertexShader}
      `;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vLocalPos = position;
        `
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

      shader.fragmentShader = `
        uniform float uBottomY;
        uniform float uTopY;
        uniform float uFogIntensity;
        uniform float uTime;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        float fastMistNoise(vec3 p) {
          float a = sin(p.x * 1.3 + cos(p.y * 1.15 + p.z * 1.4));
          float b = cos(p.z * 2.1 - sin(p.x * 1.85 - p.y * 1.6));
          return 0.55 * a + 0.45 * b;
        }
        ${shader.fragmentShader}
      `;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>
        // Normalized height across headspace [0.0 = bottom near liquid, 1.0 = top near rim]
        float headspaceH = max(0.01, uTopY - uBottomY);
        float vNorm = clamp((vLocalPos.y - uBottomY) / headspaceH, 0.0, 1.0);

        // Soft bottom fade: dissolves smoothly above liquid, eliminating any sharp cutoff or circle on the water!
        float bottomFade = smoothstep(0.0, 0.28, vNorm);

        // Soft top fade: dissolves smoothly before the vessel rim bead
        float topFade = 1.0 - smoothstep(0.72, 1.0, vNorm);

        // Organic micro-droplet mist variation using fast analytical procedural noise
        vec3 nPos = vec3(vWorldPos.xz * 12.0, vWorldPos.y * 8.0);
        float mistNoise = fastMistNoise(nPos) * 0.22 + fastMistNoise(nPos * 2.4 + vec3(4.1, 1.7, 2.9)) * 0.12;
        float streakNoise = sin(vWorldPos.y * 30.0 + fastMistNoise(vWorldPos * 5.0) * 2.0) * 0.06;
        float dropletVariation = clamp(0.85 + mistNoise + streakNoise, 0.2, 1.35);

        // Final soft mist alpha
        float baseAlpha = clamp(uFogIntensity * 0.35, 0.0, 0.40);
        float targetAlpha = baseAlpha * bottomFade * topFade * dropletVariation;

        // Soft translucent white mist color with Mie forward-scattering boost
        vec3 mistColor = vec3(0.97, 0.985, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mistColor, 0.75);
        gl_FragColor.a = targetAlpha;
        `
      );
    };

    mat.customProgramCacheKey = () => 'chemlab_condensation_fog_v2';
    return mat;
  }, [uniforms]);

  useEffect(() => {
    return () => {
      fogMaterial.dispose();
    };
  }, [fogMaterial]);

  if (!bounds || !geometry) return null;

  return (
    <group position={[0, 0, 0]}>
      <mesh ref={meshRef} renderOrder={4} geometry={geometry} material={fogMaterial} raycast={NOOP_RAYCAST} />
    </group>
  );
});

// 3. Wall Staining Evaporative Waterline Ring (conforms to conical/curved vessel walls)
export const WallStainRing = React.memo(function WallStainRing({
  vesselType,
  radius = 0.95,
  y = 0.0,
  color = '#0284c7',
  intensity = 0.6
}: {
  vesselType?: string;
  radius?: number;
  y?: number;
  color?: string;
  intensity?: number;
}) {
  const resolvedRadius = useMemo(() => {
    if (!vesselType) return radius;
    const interior = vesselInterior(vesselType);
    const contourR = contourRadius(interior.points, y);
    return contourR > 0.02 ? contourR : radius;
  }, [vesselType, y, radius]);

  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4} raycast={NOOP_RAYCAST}>
      <ringGeometry args={[resolvedRadius * 0.94, resolvedRadius * 0.995, 36]} />
      <meshBasicMaterial 
        color={color}
        transparent
        opacity={Math.min(0.85, Math.max(0.1, intensity * 0.85))}
        side={DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
});

// 4. Acid/Base Fuming Aerosol Plume (soft curling mist sprites for open conc HCl, HNO3, NH3)
export const AcidBaseFume = React.memo(function AcidBaseFume({
  yOffset = 1.0,
  color = '#f8fafc',
  intensity = 0.8
}: {
  yOffset?: number;
  color?: string;
  intensity?: number;
}) {
  const visualStore = useVesselVisualStore(), visualRuntime = useVesselVisualRuntime();
  const elapsed = useRef(0);
  const spriteRefs = useRef<(THREE.Sprite | null)[]>([]);
  const mistTexture = useMemo(() => getSoftParticleTexture(128), []);

  useFrame((_, delta) => {
    const t = (visualRuntime?.elapsed?.() ?? (elapsed.current += simulationFrameDt(delta, visualStore.getState()))) * 0.75;
    for (let idx = 0; idx < 5; idx++) {
      const sprite = spriteRefs.current[idx];
      if (!sprite) continue;
      const phase = (t + idx * 0.2) % 1.0;
      const driftAngle = t * 1.4 + idx * 1.3;
      const sway = (0.04 + phase * 0.14);
      sprite.position.set(
        Math.cos(driftAngle) * sway,
        yOffset + phase * 0.72,
        Math.sin(driftAngle) * sway
      );
      const size = 0.26 + phase * 0.48;
      sprite.scale.set(size, size, 1);
      const envelope = Math.sin(phase * Math.PI);
      (sprite.material as THREE.SpriteMaterial).opacity = Math.min(0.42, Math.max(0.02, envelope * 0.36 * intensity));
    }
  });

  return (
    <group name="acid-base-fume">
      {[0, 1, 2, 3, 4].map((idx) => (
        <sprite
          key={idx}
          ref={(el) => { spriteRefs.current[idx] = el; }}
          position={[0, yOffset + idx * 0.14, 0]}
          renderOrder={6}
          raycast={NOOP_RAYCAST}
        >
          <spriteMaterial
            map={mistTexture}
            color={color}
            transparent
            opacity={Math.min(0.4, Math.max(0.05, 0.3 * intensity))}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
});

// 5. Boiling Bumping Violent Ebullition Surge Burst (turbulent multi-bubble froth crown at liquid surface)
export const BoilingBumpingBurst = React.memo(function BoilingBumpingBurst({
  radius = 0.5,
  yOffset = 0.0
}: {
  radius?: number;
  yOffset?: number;
}) {
  const visualStore = useVesselVisualStore(), visualRuntime = useVesselVisualRuntime();
  const elapsed = useRef(0);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const slots = useMemo(() => [
    { x: 0, z: 0, phase: 0.0, size: 0.24, lift: 0.26 },
    { x: 0.34, z: 0.16, phase: 0.22, size: 0.19, lift: 0.22 },
    { x: -0.32, z: 0.20, phase: 0.41, size: 0.17, lift: 0.24 },
    { x: 0.14, z: -0.34, phase: 0.63, size: 0.20, lift: 0.20 },
    { x: -0.22, z: -0.28, phase: 0.81, size: 0.16, lift: 0.25 },
    { x: 0.38, z: -0.14, phase: 0.52, size: 0.14, lift: 0.19 },
  ], []);

  useFrame((_, delta) => {
    const t = (visualRuntime?.elapsed?.() ?? (elapsed.current += simulationFrameDt(delta, visualStore.getState()))) * 4.2;
    for (let i = 0; i < slots.length; i++) {
      const mesh = bubbleRefs.current[i];
      if (!mesh) continue;
      const slot = slots[i];
      const p = (t + slot.phase) % 1.0;
      const pop = Math.sin(p * Math.PI);
      mesh.position.set(slot.x * radius, yOffset + p * slot.lift, slot.z * radius);
      const s = Math.max(0.001, slot.size * radius * (0.45 + 0.95 * pop));
      mesh.scale.set(s * 1.15, s * (0.65 + 0.55 * p), s * 1.15);
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {slots.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => { bubbleRefs.current[idx] = el; }}
          position={[0, yOffset, 0]}
          raycast={NOOP_RAYCAST}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshPhysicalMaterial
            color="#f1f5f9"
            clearcoat={0.9}
            roughness={0.12}
            transparent
            opacity={0.34}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
});

// 6. Unified Physical Phenomena Renderer (Mist Fog, Wall Residue Stain Ring, Acid Fume, Bumping Surge, Stopper Seal)
export const VesselPhysicalEffects = React.memo(function VesselPhysicalEffects({
  vessel: suppliedVessel,
  externalCap = false,
  fogHeight = 1.0,
  fogY = 0.5,
  stainRadius = 0.8,
  stainBaseY = -0.9,
  stainHeightRange = 1.6,
  fumeY = 1.4,
  surgeRadius = 0.4,
  surgeY = -0.5
}: {
  vessel: VesselState;
  externalCap?: boolean;
  fogRadius?: number;
  fogHeight?: number;
  fogY?: number;
  stainRadius?: number;
  stainBaseY?: number;
  stainHeightRange?: number;
  fumeY?: number;
  surgeRadius?: number;
  surgeY?: number;
}) {
  const vessel = useVesselVisualState(state => state.vessels[suppliedVessel.id]) ?? suppliedVessel;
  const gasOutlet = useAppStore(state => !externalCap && state.gasTubeIds.some(id => state.gasTubes[id]?.sourceVesselId === vessel.id));
  const plug = useMemo(() => ['beaker','flask','test_tube','cylinder'].includes(vessel.type)
    ? { ...closureDimensions(vessel.type), geometry: createPlug(vessel.type) } : null, [vessel.type]);
  useEffect(() => () => plug?.geometry.dispose(), [plug]);
  if (vessel.isShattered) return null;

  const hasLiquid = vessel.volume_ml > 0.5;

  return (
    <>
      {vessel.gasProbe && !gasOutlet && !externalCap && <VesselProbe v={vessel} />}
      <WallCondensateDroplets vessel={vessel} />
      {(vessel.wallCondensation?.outer_g ?? 0) > 0 && <WallCondensateHaze vessel={vessel} side="outer" />}
      {(vessel.wallCondensation?.inner_g ?? 0) > 0 && (
        <WallCondensateHaze vessel={vessel} side="inner" />
      )}
      {(vessel.stainIntensity || 0) > 0 && (
        <WallStainRing 
          vesselType={vessel.type}
          radius={stainRadius} 
          y={stainBaseY + stainHeightRange * (vessel.stainHeight || 0.4)} 
          color={vessel.stainColor || '#0284c7'} 
          intensity={vessel.stainIntensity} 
        />
      )}
      {hasLiquid && (vessel.fumingIntensity || 0) > 0 && !vessel.isSealed && (
        <AcidBaseFume 
          yOffset={fumeY} 
          color={vessel.fumingColor || '#f8fafc'} 
          intensity={vessel.fumingIntensity} 
        />
      )}
      {hasLiquid && vessel.bumpingSurge && (
        <BoilingBumpingBurst 
          radius={surgeRadius} 
          yOffset={surgeY} 
        />
      )}
      {/* Real-world fluid overflow cascading over rim and streaming down outside wall */}
      {/* Exterior flow is rendered from finite packets by PourTransitRenderer. */}
      {/* Rubber Stopper for Sealed Containers with Overpressure Stress Indicator */}
      {vessel.isSealed && plug && !gasOutlet && !externalCap && (
        <group position={[0,plug.y,0]}>
          <mesh castShadow geometry={plug.geometry}>
            <meshStandardMaterial color="#293b48" roughness={.64} />
          </mesh>
          {(vessel.internalPressure_atm || 1.0) > 1.8 && (
            <mesh position={[0,.096,0]} rotation={[-Math.PI/2,0,0]}>
              <ringGeometry args={[plug.rim*.72, plug.rim*.81, 32]} />
              <meshBasicMaterial color="#ef4444" side={DoubleSide} />
            </mesh>
          )}
        </group>
      )}
    </>
  );
});

// ====================================================================================
// NEW LABORATORY APPARATUS COMPONENTS (>20 DISTINCT LABORATORY INSTRUMENTS)
// ====================================================================================

// 1. VOLUMETRIC FLASK (Bình định mức - 100mL calibrated measuring flask)
export const VolumetricFlask = React.memo(function VolumetricFlask({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const invertVolumetricFlask = useAppStore(state => state.invertVolumetricFlask);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('volumetric_flask', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    const state = useAppStore.getState();
    const invertTimer = state.vessels[id]?.inversionRemaining_s ?? 0;
    if (state.isSimulationPaused) return;
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        let rotZ = 0;
        let rotX = 0;
        let animY = renderPos[1];
        if (invertTimer > 0) {
          // Smooth 180° flip animation up, upside down, gentle shake, and return upright
          const t = 1 - (invertTimer / FLASK_INVERSION_DURATION_S);
          const flip = Math.sin(t * Math.PI); // 0 -> 1 -> 0
          rotZ = flip * Math.PI;
          rotX = Math.sin(t * Math.PI * 4) * 0.12 * flip; // gentle mixing oscillation
          animY += flip * 0.65;
        }
        groupRef.current.position.set(renderPos[0], animY, renderPos[2]);
        groupRef.current.rotation.set(tiltAngle + rotX, vessel?.rotationY || 0, rotZ);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { e.stopPropagation(); openVesselInfo(id); }}
      onContextMenu={(e) => { e.stopPropagation(); if (e.nativeEvent) e.nativeEvent.preventDefault(); openRadialMenu(e.clientX, e.clientY, id); }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={isChemicalDrop} isNearestPourTarget={isNearestPourTarget} />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          <RealisticLiquid 
            vesselId={id} 
            vesselType="volumetric_flask" 
            capacity_ml={vessel.capacity_ml || 100} 
          />

          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* 100mL Etched Ring Calibration Mark */}
          <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.176, 0.186, 32]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} side={DoubleSide} />
          </mesh>

          {/* Frosted Hexagonal Glass Ground Stopper */}
          <group 
            position={vessel.isSealed ? [0, 1.96, 0] : [0.65, -0.85, 0]}
            onClick={(e) => { 
              e.stopPropagation(); 
              if (!vessel.isSealed) {
                useAppStore.getState().sealVessel(id);
                return;
              }
              if (vessel.isShattered || vessel.volume_ml <= 0) return;
              invertVolumetricFlask(id); 
            }}
            onPointerOver={(e) => { 
              e.stopPropagation(); 
              document.body.style.cursor = 'pointer'; 
            }}
            onPointerOut={() => { 
              document.body.style.cursor = 'auto'; 
            }}
          >
            <mesh material={glassMats.front} castShadow>
              <cylinderGeometry args={[0.17, 0.14, 0.22, 16]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} material={glassMats.front} castShadow>
              <cylinderGeometry args={[0.26, 0.26, 0.12, 6]} />
            </mesh>
          </group>

          {/* Real-world effects: Condensation, Stain, Fume, Wall Overflow, Solids */}
          <VesselPhysicalEffects
            vessel={vessel}
            fogRadius={0.18}
            fogHeight={1.1}
            fogY={1.3}
            stainRadius={0.65}
            stainBaseY={-0.95}
            stainHeightRange={2.8}
            fumeY={2.2}
          />

          <SolidContentsRenderer vesselId={id} radius={0.65} baseY={-0.95} />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// 2. SEPARATORY FUNNEL (Phễu chiết quả lê - 150mL liquid-liquid extraction funnel)
export const SeparatoryFunnel = React.memo(function SeparatoryFunnel({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const toggleStopcock = useAppStore(state => state.toggleStopcock);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('separatory_funnel', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;
  const layers = separatedLayers(vessel);
  const capacity = vessel.capacity_ml || 150;
  const lowerColor = layers.lower === 'organic' ? vessel.immiscibleOrganicColor : vessel.liquidColor;
  const upperColor = layers.lower === 'organic' ? vessel.liquidColor : vessel.immiscibleOrganicColor;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { e.stopPropagation(); openVesselInfo(id); }}
      onContextMenu={(e) => { e.stopPropagation(); if (e.nativeEvent) e.nativeEvent.preventDefault(); openRadialMenu(e.clientX, e.clientY, id); }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={isChemicalDrop} isNearestPourTarget={isNearestPourTarget} />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          {/* Lower Aqueous Phase */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="separatory_funnel" 
            volumeOverride_ml={layers.lowerVolume_ml}
            colorOverride={lowerColor}
            capacity_ml={vessel.capacity_ml || 150} 
          />

          {/* The same reservoir clipped between the finite phase volumes. */}
          {layers.upperVolume_ml > 0 && (
            <RealisticLiquid vesselId={id} vesselType="separatory_funnel"
              volumeOverride_ml={layers.lowerVolume_ml + layers.upperVolume_ml}
              bottomVolume_ml={layers.lowerVolume_ml} colorOverride={upperColor || '#f8fafc'}
              capacity_ml={capacity} />
          )}

          <SolidContentsRenderer vesselId={id} radius={0.8} baseY={-0.45} />

          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Authentic Cast Iron Retort Stand & Ring Clamp Support */}
          <group position={[0, 0, 0]}>
            {/* Cast Iron Retort Base */}
            <mesh position={[-0.85, -1.22, 0]} receiveShadow castShadow>
              <boxGeometry args={[1.35, 0.12, 0.95]} />
              <meshStandardMaterial color="#1e293b" roughness={0.7} metalness={0.75} />
            </mesh>
            {/* Vertical Steel Support Rod */}
            <mesh position={[-1.25, 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 3.4, 16]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.9} />
            </mesh>
            {/* Steel Top Cap */}
            <mesh position={[-1.25, 2.15, 0]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
            </mesh>
            {/* Bosshead Clamp */}
            <mesh position={[-1.25, 0.65, 0]} castShadow>
              <boxGeometry args={[0.13, 0.13, 0.13]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
            </mesh>
            {/* Bosshead Thumbscrew */}
            <mesh position={[-1.33, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, 0.12, 12]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} />
            </mesh>
            {/* Retort Ring Extension Arm */}
            <mesh position={[-1.08, 0.65, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.035, 0.035, 0.28, 12]} />
              <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.8} />
            </mesh>
            {/* Support Iron Ring Encircling Pear Funnel Bulb */}
            <mesh position={[0, 0.65, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.94, 0.04, 16, 36]} />
              <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.75} />
            </mesh>
          </group>

          {/* PTFE Stopcock Valve Body & Turn Handle */}
          <group position={[0, -0.45, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={glassMats.front}>
              <cylinderGeometry args={[0.16, 0.16, 0.44, 16]} />
            </mesh>
            <group 
              position={[0, 0, 0.24]} 
              rotation={[0, 0, vessel.stopcockOpen ? Math.PI / 2 : 0]}
              onClick={(e) => { 
                e.stopPropagation(); 
                toggleStopcock(id); 
              }}
              onPointerOver={(e) => { 
                e.stopPropagation(); 
                document.body.style.cursor = 'pointer'; 
              }}
              onPointerOut={() => { 
                document.body.style.cursor = 'auto'; 
              }}
            >
              <mesh castShadow>
                <cylinderGeometry args={[0.07, 0.07, 0.52, 16]} />
                <meshStandardMaterial color={vessel.stopcockOpen ? "#16a34a" : "#2563eb"} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.18, 0]} castShadow>
                <boxGeometry args={[0.24, 0.12, 0.12]} />
                <meshStandardMaterial color={vessel.stopcockOpen ? "#15803d" : "#1d4ed8"} roughness={0.3} />
              </mesh>
            </group>
          </group>

          {/* The finite transport renderer owns discharged liquid. */}

          {/* Ground Glass Stopper on Top */}
          {vessel.isSealed && <group name={`separatory_stopper_${id}`} position={[0, 1.88, 0]}>
            <mesh material={glassMats.front} castShadow>
              <cylinderGeometry args={[0.24, 0.19, 0.22, 16]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} material={glassMats.front} castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.12, 6]} />
            </mesh>
          </group>}

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.5}
            fogHeight={0.8}
            fogY={1.0}
            stainRadius={0.75}
            stainBaseY={-0.45}
            stainHeightRange={1.8}
            fumeY={2.0}
            surgeRadius={0.4}
            surgeY={0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// 3. FILTER FUNNEL (Phễu lọc thủy tinh có giấy lọc - 75mL filtration funnel)
export const FilterFunnel = React.memo(function FilterFunnel({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('filter_funnel', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { e.stopPropagation(); openVesselInfo(id); }}
      onContextMenu={(e) => { e.stopPropagation(); if (e.nativeEvent) e.nativeEvent.preventDefault(); openRadialMenu(e.clientX, e.clientY, id); }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={isChemicalDrop} isNearestPourTarget={isNearestPourTarget} />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Standalone Retort Support Ring Stand when resting on workbench table */}
          {position[1] < 0.35 && (
            <group position={[0, 0, 0]}>
              {/* Heavy Cast Iron Base Plate */}
              <mesh position={[-0.65, -1.12, 0]} receiveShadow castShadow>
                <boxGeometry args={[0.9, 0.08, 0.7]} />
                <meshStandardMaterial color="#1e293b" roughness={0.7} metalness={0.7} />
              </mesh>
              {/* Vertical Support Rod */}
              <mesh position={[-0.9, 0.05, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, 2.3, 16]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.85} />
              </mesh>
              {/* Rod Top Cap */}
              <mesh position={[-0.9, 1.2, 0]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} />
              </mesh>
              {/* Bosshead Clamp */}
              <mesh position={[-0.9, 0.22, 0]} castShadow>
                <boxGeometry args={[0.10, 0.10, 0.10]} />
                <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.6} />
              </mesh>
              {/* Bosshead Thumbscrew */}
              <mesh position={[-0.97, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.02, 0.02, 0.09, 12]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} />
              </mesh>
              {/* Ring Extension Arm */}
              <mesh position={[-0.72, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 0.32, 12]} />
                <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.8} />
              </mesh>
              {/* Support Iron Ring Cradling Funnel Cone */}
              <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.46, 0.035, 16, 32]} />
                <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.75} />
              </mesh>
            </group>
          )}

          {/* Porous White Cellulose Filter Paper Cone */}
          <mesh position={[0, 0.38, 0]}>
            <coneGeometry args={[0.88, 0.82, 32, 1, true]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.92} side={DoubleSide} />
          </mesh>

          {/* Retained Precipitate Cake on Filter Paper Cone */}
          {((vessel.filterPaperResidue_g || 0) > 0 || (vessel.hasPrecipitate && (vessel.precipitateAmount_g || 0) > 0)) && (
            <mesh position={[0, 0.28, 0]}>
              <cylinderGeometry args={[0.48, 0.42, Math.max(0.006, Math.min(0.16, (vessel.filterPaperResidue_g || 0) * 0.015)), 24]} />
              <meshStandardMaterial 
                color={vessel.precipitateColor || getChemical(vessel.filterPaperResidueSubstance || '').color || '#f8fafc'}
                roughness={0.96} 
                side={DoubleSide} 
              />
            </mesh>
          )}

          {/* Liquid Pool inside Filter Paper */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="filter_funnel" 
            capacity_ml={vessel.capacity_ml || 75} 
          />

          {/* Filtrate is drawn from its finite released parcels. */}

          <SolidContentsRenderer vesselId={id} radius={0.45} baseY={0.08} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.6}
            fogHeight={0.6}
            fogY={0.8}
            stainRadius={0.7}
            stainBaseY={-0.10}
            stainHeightRange={0.9}
            fumeY={1.2}
            surgeRadius={0.35}
            surgeY={0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// 4. MORTAR & PESTLE (Cối và chày sứ nghiền hóa chất - 80mL porcelain mortar)
export const MortarPestle = React.memo(function MortarPestle({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const grindMortar = useAppStore(state => state.grindMortar);

  const [tiltAngle, setTiltAngle] = useState(0);
  const grindTimer = useRef(0);
  const pestleTime = useRef(0);
  const groupRef = useRef<THREE.Group>(null);
  const pestleRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const ceramicMats = useMemo(() => getCeramicMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('mortar_pestle', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    const dt = simulationFrameDt(delta, useAppStore.getState());
    pestleTime.current += dt;
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }
    grindTimer.current = Math.max(0, grindTimer.current - dt);

    if (groupRef.current) {
      const session = PourController.getSession();
      if (session && session.sourceId === id && session.sourcePos) {
        groupRef.current.position.set(...session.sourcePos);
        groupRef.current.rotation.set(0, vessel?.rotationY || 0, session.sourceRotationZ || -session.tilt);
      } else {
        const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
        groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
        groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
      }
    }

    if (pestleRef.current) {
      if (grindTimer.current > 0) {
        // High-speed energetic circular grinding animation against bowl basin
        const t = pestleTime.current * 18;
        const radius = 0.22 + Math.sin(t * 0.5) * 0.08;
        pestleRef.current.position.x = Math.cos(t) * radius;
        pestleRef.current.position.z = Math.sin(t) * radius;
        pestleRef.current.position.y = 0.18 + Math.abs(Math.sin(t * 2)) * 0.04;
        pestleRef.current.rotation.y = t * 1.5;
        pestleRef.current.rotation.z = -0.38 + Math.cos(t) * 0.12;
        pestleRef.current.rotation.x = Math.sin(t) * 0.12;
      } else if (isSelected || isHovered) {
        const t = pestleTime.current * 5;
        pestleRef.current.position.x = 0.15 + Math.cos(t) * 0.10;
        pestleRef.current.position.y = 0.22;
        pestleRef.current.position.z = Math.sin(t) * 0.10;
        pestleRef.current.rotation.x = 0.12;
        pestleRef.current.rotation.y = t * 0.7;
        pestleRef.current.rotation.z = -0.32 + Math.sin(t) * 0.06;
      } else {
        pestleRef.current.position.set(0.18, 0.22, 0);
        pestleRef.current.rotation.set(0.12, 0, -0.38);
      }
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { e.stopPropagation(); openVesselInfo(id); }}
      onContextMenu={(e) => { e.stopPropagation(); if (e.nativeEvent) e.nativeEvent.preventDefault(); openRadialMenu(e.clientX, e.clientY, id); }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={isChemicalDrop} isNearestPourTarget={isNearestPourTarget} />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {/* Heavy Glazed Porcelain Body */}
          <mesh geometry={latheGeom.outer} material={ceramicMats.front} renderOrder={2} castShadow receiveShadow />

          {/* Rough Unglazed Grinding Basin Floor */}
          <mesh position={[0, -0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 32]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.95} metalness={0.0} />
          </mesh>

          {/* Liquid Contents (if paste/slurry) */}
          <RealisticLiquid 
            vesselId={id} 
            vesselType="mortar_pestle" 
            capacity_ml={vessel.capacity_ml || 80} 
          />

          {/* Porcelain Pestle Rod */}
          <group 
            ref={pestleRef} 
            name={`mortar-pestle-${id}`}
            position={[0.18, 0.22, 0]} 
            rotation={[0.12, 0, -0.38]}
            onClick={(e) => { 
              e.stopPropagation(); 
              grindMortar(id); 
              grindTimer.current = 1.8;
            }}
            onPointerOver={(e) => { 
              e.stopPropagation(); 
              document.body.style.cursor = 'pointer'; 
            }}
            onPointerOut={() => { 
              document.body.style.cursor = 'auto'; 
            }}
          >
            <mesh position={[0, -0.42, 0]} material={ceramicMats.front} castShadow>
              <sphereGeometry args={[0.22, 24, 24]} />
            </mesh>
            <mesh position={[0, 0.24, 0]} material={ceramicMats.front} castShadow>
              <cylinderGeometry args={[0.11, 0.16, 1.25, 24]} />
            </mesh>
            <mesh position={[0, 0.90, 0]} material={ceramicMats.front} castShadow>
              <sphereGeometry args={[0.15, 16, 16]} />
            </mesh>
          </group>

          {/* Solid Crystals or Pulverized Powder */}
          <SolidContentsRenderer vesselId={id} radius={0.65} baseY={-0.42} />

          {/* Real-World Mechanisms: Condensation, Stain, Fume, Boiling Bumping */}
          <VesselPhysicalEffects 
            vessel={vessel}
            fogRadius={0.55}
            fogHeight={0.5}
            fogY={0.3}
            stainRadius={0.6}
            stainBaseY={-0.42}
            stainHeightRange={0.7}
            fumeY={0.6}
            surgeRadius={0.35}
            surgeY={-0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// 5. LIEBIG CONDENSER (Ống sinh hàn Liebig - 120mL cooling condenser)
export const LiebigCondenser = React.memo(function LiebigCondenser({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const isChemicalDrop = useAppStore(state => !!state.isDraggingChemical && (state.hoveredVesselId === id || state.selectedVesselId === id));
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const toggleCondenserWater = useAppStore(state => state.toggleCondenserWater);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);
  const latheGeom = useMemo(() => createVesselLatheGeometry('condenser', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
      groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
      groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      rotation={[0, vessel.rotationY || 0, 0]}
      onClick={(e) => { e.stopPropagation(); openVesselInfo(id); }}
      onContextMenu={(e) => { e.stopPropagation(); if (e.nativeEvent) e.nativeEvent.preventDefault(); openRadialMenu(e.clientX, e.clientY, id); }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselBodyScale vessel={vessel}>
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={isChemicalDrop} isNearestPourTarget={isNearestPourTarget} />

      {vessel.isShattered ? (
        null
      ) : (
        <>
          {effectiveTier !== 'low' && (
            <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} raycast={NOOP_RAYCAST} />
          )}

          <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} />

          {/* Shimmering Cooling Water Sleeve */}
          <mesh 
            position={[0, 0.22, 0]}
            onClick={(e) => { e.stopPropagation(); toggleCondenserWater(id); }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
          >
            <cylinderGeometry args={[0.34, 0.34, 2.05, 32, 1, true]} />
            <meshPhysicalMaterial 
              color={vessel.coolingWaterActive ? "#38bdf8" : "#bae6fd"} 
              clearcoat={1.0}
              roughness={vessel.coolingWaterActive ? 0.08 : 0.05} 
              transparent 
              opacity={vessel.coolingWaterActive ? 0.45 : 0.24} 
              depthWrite={false}
            />
          </mesh>

          {/* Water Inlet Nipple (Bottom) & Outlet Nipple (Top) */}
          <group 
            position={[0.38, -0.65, 0]} 
            rotation={[0, 0, Math.PI / 2]}
            onClick={(e) => { e.stopPropagation(); toggleCondenserWater(id); }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
          >
            <mesh material={glassMats.front} castShadow>
              <cylinderGeometry args={[0.06, 0.06, 0.35, 16]} />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.14, 16]} />
              <meshStandardMaterial color={vessel.coolingWaterActive ? "#0284c7" : "#f97316"} roughness={0.6} />
            </mesh>
          </group>

          <group 
            position={[-0.38, 1.05, 0]} 
            rotation={[0, 0, -Math.PI / 2]}
            onClick={(e) => { e.stopPropagation(); toggleCondenserWater(id); }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
          >
            <mesh material={glassMats.front} castShadow>
              <cylinderGeometry args={[0.06, 0.06, 0.35, 16]} />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.14, 16]} />
              <meshStandardMaterial color={vessel.coolingWaterActive ? "#0284c7" : "#f97316"} roughness={0.6} />
            </mesh>
          </group>

          {/* Laboratory Clamp Stand Support */}
          <group position={[-0.55, 0.2, 0]}>
            <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.38, 0.04, 12, 24, Math.PI]} />
              <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 0.5, 12]} />
              <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>

          <RealisticLiquid 
            vesselId={id} 
            vesselType="condenser" 
            capacity_ml={vessel.capacity_ml || 120} 
          />

          <VesselPhysicalEffects
            vessel={vessel}
            fogRadius={0.14}
            fogHeight={2.5}
            fogY={0.2}
          />
        </>
      )}
    </VesselBodyScale>
    </group>
  );
});

// 6. TEST TUBE RACK (Giá để ống nghiệm gỗ/acrylic - holds multiple test tubes)
export const TestTubeRack = React.memo(function TestTubeRack({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const placeTestTubeInRack = useAppStore(state => state.placeTestTubeInRack);
  const removeTestTubeFromRack = useAppStore(state => state.removeTestTubeFromRack);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);

  const groupRef = useRef<THREE.Group>(null);
  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);

  useFrame(() => {
    if (groupRef.current) {
      const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
      groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      onClick={(e) => { e.stopPropagation(); openVesselInfo(id); }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={false} isNearestPourTarget={isNearestPourTarget} />

      {/* Wooden Lab Base Plate */}
      <mesh position={[0, -0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.2, 0.12, 0.9]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      {/* Wooden Top Shelf Plate */}
      <mesh position={[0, 0.65, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.2, 0.10, 0.9]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>

      {/* 4 Vertical Pillar Posts */}
      {[-0.95, 0.95].map((x, i) => (
        [-0.32, 0.32].map((z, j) => (
          <mesh key={`${i}-${j}`} position={[x, 0.25, z]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.8, 12]} />
            <meshStandardMaterial color="#92400e" roughness={0.6} />
          </mesh>
        ))
      ))}

      {/* 4 Interactive Test Tube Rack Slots */}
      {[-0.65, -0.22, 0.22, 0.65].map((x, idx) => {
        const slottedTubeId = vessel.slottedTestTubeIds?.[idx];
        return (
          <group 
            key={idx} 
            position={[x, 0.66, 0]}
            onClick={(e) => {
              e.stopPropagation();
              if (slottedTubeId) {
                removeTestTubeFromRack(id, slottedTubeId);
              } else if (selectedVesselId && useAppStore.getState().vessels[selectedVesselId]?.type === 'test_tube') {
                placeTestTubeInRack(id, selectedVesselId);
              }
            }}
            onPointerOver={(e) => { 
              e.stopPropagation(); 
              document.body.style.cursor = 'pointer'; 
            }}
            onPointerOut={() => { 
              document.body.style.cursor = 'auto'; 
            }}
          >
            {/* Slot aperture ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.13, 0.17, 24]} />
              <meshStandardMaterial color="#451a03" roughness={0.8} side={DoubleSide} />
            </mesh>
            {/* Visual indicator when empty */}
            {!slottedTubeId && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.12, 16]} />
                <meshBasicMaterial color="#1e1b4b" transparent opacity={0.3} side={DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 4 Drying Pegs */}
      {[-0.65, -0.22, 0.22, 0.65].map((x, idx) => (
        <mesh key={`peg-${idx}`} position={[x, 0.35, -0.32]} rotation={[0.4, 0, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.55, 12]} />
          <meshStandardMaterial color="#b45309" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
});

// 7. WASH BOTTLE (Bình tia nước cất PE - 250mL squeeze wash bottle)
export const WashBottle = React.memo(function WashBottle({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isDropTarget = useAppStore(state => !!state.draggingVesselId && state.draggingVesselId !== id);
  const isNearestPourTarget = useAppStore(state => state.nearestPourTargetId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const rinsing = useAppStore(state => state.instrumentRinse?.bottleId === id);
  const dispenseProblem = useAppStore(state => washBottleSqueezeProblem(state, id));

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const squirtWashBottle = useAppStore(state => state.squirtWashBottle);

  const [tiltAngle, setTiltAngle] = useState(0);
  const groupRef = useRef<THREE.Group>(null);
  const rinseMotion = useRef(new RinsePoseMotion());
  const latheGeom = useMemo(() => createVesselLatheGeometry('wash_bottle', 36), []);
  useEffect(() => () => { latheGeom.outer.dispose(); latheGeom.inner.dispose(); }, [latheGeom]);

  useFrame((_, delta) => {
    if (groupRef.current && vessel) {
      const state = useAppStore.getState();
      const rinse = state.instrumentRinse?.bottleId === id ? state.instrumentRinse : null;
      if (rinseMotion.current.apply(groupRef.current, rinse, rinse && rinseBottlePose(rinse, vessel), {
        position: [...position], rotation: [tiltAngle, vessel.rotationY || 0, 0],
      }, simulationFrameDt(delta, state), state.pourEpoch)) return;
    }
    if (tiltAngle > 0 && !isSelected && !isHovered) {
      setTiltAngle(prev => Math.max(0, prev - delta * 2.5));
    }

    if (groupRef.current) {
      const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
      groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
      groupRef.current.rotation.set(tiltAngle, vessel?.rotationY || 0, vessel?.rotationZ || 0);
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      name={`wash-bottle-${id}`}
      position={position}
      onClick={(e) => { e.stopPropagation(); if (!rinsing && !rinseMotion.current.hasPose) openVesselInfo(id); }}
      onPointerDown={(e) => { e.stopPropagation(); if (rinsing || rinseMotion.current.hasPose) return; openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); if (!rinsing && !rinseMotion.current.hasPose) setHoveredVesselId(id); document.body.style.cursor = rinsing || rinseMotion.current.hasPose ? 'wait' : vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselBodyScale vessel={vessel} presentationDriven={() => useAppStore.getState().instrumentRinse?.bottleId === id || rinseMotion.current.hasPose}>
      <VesselFloorRing isSelected={isSelected} isDropTarget={isDropTarget} isChemicalDrop={false} isNearestPourTarget={isNearestPourTarget} />

      {/* Translucent LDPE Plastic Body */}
      <mesh geometry={latheGeom.outer} castShadow receiveShadow>
        <meshPhysicalMaterial 
          color="#f8fafc"
          roughness={0.32}
          clearcoat={0.5}
          transparent
          opacity={0.44}
          depthWrite={false}
        />
      </mesh>

      {/* Liquid Contents inside */}
      <RealisticLiquid 
        vesselId={id} 
        vesselType="wash_bottle" 
        capacity_ml={vessel.capacity_ml || 250} 
      />

      {/* Red Threaded Cap & Squeeze Trigger */}
      <group 
        position={[0, 1.38, 0]}
        onClick={(e) => { e.stopPropagation(); if (!rinsing && !rinseMotion.current.hasPose) squirtWashBottle(id); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = rinsing || rinseMotion.current.hasPose ? 'wait' : dispenseProblem ? 'not-allowed' : 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <mesh position={[0,-.09,0]} scale={[.34,.18,.34]} castShadow>
          <primitive object={capMesh} attach="geometry" dispose={null} />
          <meshStandardMaterial color="#ef4444" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.10, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.08, 16]} />
          <meshStandardMaterial color="#dc2626" roughness={0.3} />
        </mesh>
      </group>

      {/* Internal Siphon Tube */}
      <mesh position={[0.04, 0.15, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 2.1, 12]} />
        <meshPhysicalMaterial color="#e2e8f0" roughness={0.2} clearcoat={0.6} transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Angled Curved Swan-Neck Dispensing Tube */}
      <group 
        position={[0.06, 1.48, 0]}
        onClick={(e) => { e.stopPropagation(); if (!rinsing && !rinseMotion.current.hasPose) squirtWashBottle(id); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = rinsing || rinseMotion.current.hasPose ? 'wait' : dispenseProblem ? 'not-allowed' : 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.44, 16]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.2} clearcoat={0.6} transparent opacity={0.55} depthWrite={false} />
        </mesh>
        <mesh position={[0.18, 0.42, 0]} rotation={[0, 0, -Math.PI / 3]}>
          <cylinderGeometry args={[0.04, 0.045, 0.45, 16]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.2} clearcoat={0.6} transparent opacity={0.55} depthWrite={false} />
        </mesh>
        <mesh position={[0.34, 0.48, 0]} rotation={[0, 0, -Math.PI / 2.5]} castShadow>
          <coneGeometry args={[0.045, 0.18, 16]} />
          <meshStandardMaterial color="#ef4444" roughness={0.3} />
        </mesh>
      </group>
    </VesselBodyScale>
    </group>
  );
});

// 8. LAB TONGS (Kẹp gắp chén nung / kẹp cốc - stainless steel laboratory tongs)
export const LabTongs = React.memo(function LabTongs({ position, id }: { position: [number, number, number], id: string }) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const isHovered = useAppStore(state => state.hoveredVesselId === id);
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);

  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);
  const toggleGripWithTongs = useAppStore(state => state.toggleGripWithTongs);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);

  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      const renderPos = isDragging ? [position[0], position[1] + 0.35, position[2]] : position;
      groupRef.current.position.set(renderPos[0], renderPos[1], renderPos[2]);
    }
  }, FRAME_ORDER.vesselPose);

  if (!vessel) return null;

  return (
    <group 
      ref={groupRef}
      position={position}
      onClick={(e) => { 
        e.stopPropagation(); 
        if (vessel.grippedVesselId) {
          toggleGripWithTongs(id, vessel.grippedVesselId);
        } else if (selectedVesselId && selectedVesselId !== id) {
          toggleGripWithTongs(id, selectedVesselId);
        } else {
          openVesselInfo(id); 
        }
      }}
      onPointerDown={(e) => { e.stopPropagation(); openVesselInfo(id); if (moveMode && !vessel.isLocked) setDraggingVesselId(id); }}
      onPointerOver={(e) => { e.stopPropagation(); setHoveredVesselId(id); document.body.style.cursor = vessel.isLocked ? 'not-allowed' : (moveMode ? 'grab' : 'pointer'); }}
      onPointerOut={() => { setHoveredVesselId(null); document.body.style.cursor = 'auto'; }}
    >
      <VesselFloorRing isSelected={isSelected} isDropTarget={false} isChemicalDrop={false} isNearestPourTarget={false} />

      {/* Stainless Steel Scissor Laboratory Tongs */}
      <group position={[0, 0.45, 0]}>
        {/* Pivot Rivet */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.12, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* Arm A */}
        <group position={[0, 0, 0.03]} rotation={[0, 0, 0.15]}>
          <mesh position={[-0.15, -0.55, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 1.1, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.25, -1.15, 0]} rotation={[0, 0, Math.PI / 4]}>
            <torusGeometry args={[0.18, 0.03, 12, 24]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.15, 0.45, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.9, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.22, 0.95, 0]} rotation={[0, 0, -Math.PI / 4]}>
            <torusGeometry args={[0.22, 0.032, 12, 24, Math.PI * 0.7]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>

        {/* Arm B */}
        <group position={[0, 0, -0.03]} rotation={[0, 0, -0.15]}>
          <mesh position={[0.15, -0.55, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 1.1, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.25, -1.15, 0]} rotation={[0, 0, -Math.PI / 4]}>
            <torusGeometry args={[0.18, 0.03, 12, 24]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.15, 0.45, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.9, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.22, 0.95, 0]} rotation={[0, 0, Math.PI / 4]}>
            <torusGeometry args={[0.22, 0.032, 12, 24, Math.PI * 0.7]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      </group>
    </group>
  );
});
