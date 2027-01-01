import { stockReceiverProblem } from '../../handling/stockDoseTarget';
import { BenchContacts, SlateSurface } from '../../render/BenchContacts';
import {watchInterruption} from './interactions/watchInterruption';
import {RodPalette,RodTargets} from './interactions/RodControls';
import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { FRAME_ORDER } from '../../simulation/core/frameOrder';
import { Grid, Environment, Lightformer } from '@react-three/drei';
import { ContactShadows } from '../../render/ContactShadows';
import * as THREE from 'three';
import { PostFX } from '../../vfx/post/PostFX';
import { useQualityStore, getQualitySettings, QualityTier } from '../../vfx/quality';
import { getLaboratoryTileTexture, getSkyGradientTexture, getSunbeamTexture, getSafetyPosterTexture } from '../../vfx/textures';
import { getBenchNormalTexture } from '../../vfx/materials/benchNormal';
import { SunbeamDust } from '../../vfx/environment/SunbeamDust';
import { 
  Beaker, Flask, TestTube, GraduatedCylinder, WatchGlass, EvaporatingDish, Crucible, PetriDish, 
  VolumetricFlask, SeparatoryFunnel, FilterFunnel, MortarPestle, LiebigCondenser, TestTubeRack, WashBottle, LabTongs,
  Bottle, BuretteApparatus, DigitalBalance 
} from './Vessels';
import { AlcoholBurner } from './AlcoholBurner';
import { BenchTorch } from './BenchTorch';
import { AddingAnimation, VesselPourAnimation } from './PouringBottle';
import { SodiumDoseAnimation } from './SodiumDoseAnimation';
import { GasDeliveryAnimation } from './GasDeliveryAnimation';
import { litBurnerAtRay, prepLanding } from '../../handling/prepDropTarget';
import { SpecimenPrepStation } from './SpecimenPrepStation';
import { GasDeliveryTubeRenderer } from './GasDeliveryTubeRenderer';
import { PerformanceHUD } from './PerformanceHUD';
import { CameraControls } from './CameraControls';
import { TourVesselFocus } from './TourVesselFocus';
import { PipettePalette, PipetteTargets } from './interactions/PipetteControls';
import {BuretteTargets,BuretteControls,finishBurettePlacement} from './interactions/BuretteControls';
import { InteractivePipette } from './interactions/InteractivePipette';
import { InteractiveStirringRod } from './interactions/InteractiveStirringRod';
import { InteractiveThermometer } from './interactions/InteractiveThermometer';
import { InteractivePhMeter } from './interactions/InteractivePhMeter';
import { InteractiveSpatula } from './interactions/InteractiveSpatula';
import { InstrumentRinseAnimation } from './interactions/InstrumentRinseAnimation';
import { InteractiveSponge } from './interactions/InteractiveSponge';
import { WorkbenchSpills } from './WorkbenchSpills';
import { useAppStore, getChemical } from '../../store/useAppStore';
import { VfxDirector } from '../../vfx/director';
import { PhysicalStreamRenderer } from '../../pour/render/PhysicalStreamRenderer';
import { SimulationDebugGizmos } from '../../simulation/render/SimulationDebugGizmos';
import { PourController } from '../../pour/controller/PourController';
import { wheelRouter } from '../../input/WheelRouter';
import { HandRig } from '../../handling/HandRig';
import { ShardsRenderer } from './ShardsRenderer';
import { RetortStand } from '../../apparatus/Stand';
import { RetortClamp } from '../../apparatus/Clamp';
import { Stopper } from '../../apparatus/Stopper';
import { PneumaticTrough } from '../../apparatus/Trough';
import { HotPlate } from '../../apparatus/HotPlate';
import { openRadialMenu } from '../../ui/RadialMenu';
import { TouchGestureRecognizer } from '../../input/TouchGestures';
import { getVesselGripSpec } from '../../handling/gripPoints';
import { clampLift } from '../../handling/limits';
import { VesselFloorRing } from './Vessels';
import { isPositionOnBalancePan, LAB_PHYSICS } from '../../engine/interactionEngine';
import { balancePanVesselPosition, isVesselSupportedByBalance, restingVesselHeight } from '../../handling/vesselRest';
import { useToolDockStore } from '../../handling/toolDockState';
import { instrumentHome } from '../../handling/instrumentCatalog';
import { useSampleRecorder } from '../../handling/sampleRecorder';
import { FrameTelemetry } from '../../render/FrameTelemetry';
import { RenderActivity } from '../../render/RenderActivity';
import { ShaderPrewarmer } from '../../render/ShaderPrewarmer';
import { useRenderDpr } from '../../render/renderResolution';
import { labSound } from '../../utils/audio';
import { LessonScene } from '../../lesson/LessonScene';
import { PhysicsScene } from '../../physical/PhysicsScene';
import { StockMechanicsScene } from '../../physical/StockMechanicsScene';
import { physicalEffectsRuntime } from '../../simulation/core/PhysicalEffectsRuntime';
import { LAB_GEOMETRY, CABINET_CENTER_Y_SCENE, CABINET_HEIGHT_SCENE } from '../../core/labGeometry';
import { NOOP_RAYCAST } from '../../utils/raycast';

const BENCH_NORMAL_SCALE = new THREE.Vector2(0.08, 0.08);
const TILE_NORMAL_SCALE = new THREE.Vector2(0.3, 0.3);

/** Gates directional shadow map updates so static & camera-orbit frames skip
 * redundant full-scene shadow passes while moving/tilting/spawning vessels
 * always refresh shadows smoothly on the next frame. */
function ShadowMapUpdater() {
  const gl = useThree(state => state.gl);
  const lastSigRef = useRef('');
  const lastPrep = useRef(useAppStore.getState().benchPrep);
  const warmupFramesRef = useRef(8);

  useEffect(() => {
    const prevAuto = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    warmupFramesRef.current = 8;
    return () => {
      gl.shadowMap.autoUpdate = prevAuto;
    };
  }, [gl]);

  useFrame(() => {
    if (!gl.shadowMap.enabled) return;
    if (warmupFramesRef.current > 0) {
      warmupFramesRef.current--;
      gl.shadowMap.needsUpdate = true;
      return;
    }
    const s = useAppStore.getState();
    // Always update during active dragging, pouring, or shattering animations
    if (s.isPrepInteracting || s.pendingBenchDrops.length || s.draggingVesselId || s.pouringChemical || s.vesselPourAnimation || s.inFlightPours.length > 0) {
      gl.shadowMap.needsUpdate = true;
      return;
    }
    let sig = `${s.vesselIds.length}|${s.burnerIds.length}|${s.activeTool ?? ''}|${s.spills.length}`;
    for (const id of s.vesselIds) {
      const v = s.vessels[id];
      if (!v) continue;
      sig += `;${id}:${v.position[0].toFixed(2)},${v.position[1].toFixed(2)},${v.position[2].toFixed(2)},${(v.rotationZ ?? 0).toFixed(2)},${v.isShattered ? 1 : 0}`;
    }
    for (const id of s.burnerIds) {
      const b = s.burners[id];
      if (!b) continue;
      sig += `;b${id}:${b.position[0].toFixed(2)},${b.position[2].toFixed(2)}`;
    }
    if (sig !== lastSigRef.current || lastPrep.current !== s.benchPrep) {
      lastPrep.current = s.benchPrep;
      lastSigRef.current = sig;
      gl.shadowMap.needsUpdate = true;
    }
  });

  return null;
}

function DragDropRaycaster() {
  const { camera, gl } = useThree();
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const setHoveredBurnerId = useAppStore(state => state.setHoveredBurnerId);
  const setPendingDispense = useAppStore(state => state.setPendingDispense);
  const applyChemicalToBurner = useAppStore(state => state.applyChemicalToBurner);
  const setIsDraggingChemical = useAppStore(state => state.setIsDraggingChemical);

  useEffect(() => {
    const canvasEl = gl.domElement;
    const raycaster = new THREE.Raycaster();
    // Table plane at canonical default vessel rest origin
    const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAB_GEOMETRY.defaultVesselOrigin_scene);
    const intersectPoint = new THREE.Vector3();
    const mouse = new THREE.Vector2();
    const projVec = new THREE.Vector3();
    let cachedRect = canvasEl.getBoundingClientRect();
    const refreshRect = () => { cachedRect = canvasEl.getBoundingClientRect(); };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshRect) : null;
    ro?.observe(canvasEl);
    window.addEventListener('scroll', refreshRect, { passive: true });
    window.addEventListener('resize', refreshRect, { passive: true });

    type DropTarget = { kind: 'vessel' | 'burner'; id: string } | null;

    const getNearestDropTarget = (clientX: number, clientY: number, formula = useAppStore.getState().isDraggingChemical): DropTarget => {
      const rect = cachedRect.width > 0 ? cachedRect : canvasEl.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }

      // Convert client coordinates to normalized device coordinates (-1 to +1)
      mouse.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );

      raycaster.setFromCamera(mouse, camera);

      const state = useAppStore.getState();
      const vessels = state.vessels;
      const burners = state.burners;

      if (formula && getChemical(formula)?.type === 'solid') {
        const hit = prepLanding(raycaster.ray,vessels,burners,state.instrumentRinse?.bottleId);
        if (hit?.kind === 'vessel' || hit?.kind === 'blocked') return {kind:'vessel',id:hit.id};
        if (hit?.kind === 'tripod') return {kind:'burner',id:hit.id};
        const lit = litBurnerAtRay(raycaster.ray, burners);
        if (lit) return { kind: 'burner', id: lit };
        return null;
      }
      // 1. Check 2D screen proximity to burner flame zone first so aiming right at the flame always hits the burner
      let bestScreenBurner: { id: string; px: number } | null = null;
      for (const [id, burner] of Object.entries(burners)) {
        // Test both the flame center (y + 1.15) and glass lamp body (y + 0.45)
        for (const yOff of [1.15, 0.45]) {
          projVec.set(burner.position[0], burner.position[1] + yOff, burner.position[2]);
          projVec.project(camera);
          if (projVec.z > 1) continue;
          const sx = ((projVec.x + 1) / 2) * rect.width + rect.left;
          const sy = ((-projVec.y + 1) / 2) * rect.height + rect.top;
          const px = Math.hypot(clientX - sx, clientY - sy);
          if (px < 88 && (!bestScreenBurner || px < bestScreenBurner.px)) {
            bestScreenBurner = { id, px };
          }
        }
      }

      // Check 2D screen proximity to vessels to resolve overlap accurately
      let bestScreenVessel: { id: string; px: number } | null = null;
      for (const [id, vessel] of Object.entries(vessels)) {
        if (id.startsWith('lesson_vessel_')) continue;
        projVec.set(vessel.position[0], vessel.position[1] + 0.6, vessel.position[2]);
        projVec.project(camera);
        if (projVec.z > 1) continue;
        const sx = ((projVec.x + 1) / 2) * rect.width + rect.left;
        const sy = ((-projVec.y + 1) / 2) * rect.height + rect.top;
        const px = Math.hypot(clientX - sx, clientY - sy);
        if (px < 95 && (!bestScreenVessel || px < bestScreenVessel.px)) {
          bestScreenVessel = { id, px };
        }
      }

      if (bestScreenBurner && (!bestScreenVessel || bestScreenBurner.px <= bestScreenVessel.px + 12)) {
        return { kind: 'burner', id: bestScreenBurner.id };
      }

      // 2. 3D bench plane intersection for vessels and burners
      let closestTarget: DropTarget = null;
      let minDistance3D = 2.4;

      const hasIntersect = raycaster.ray.intersectPlane(tablePlane, intersectPoint);
      if (hasIntersect) {
        for (const [id, vessel] of Object.entries(vessels)) {
          if (id.startsWith('lesson_vessel_')) continue;
          const dx = vessel.position[0] - intersectPoint.x;
          const dz = vessel.position[2] - intersectPoint.z;
          const dist3D = Math.hypot(dx, dz);
          if (dist3D < minDistance3D) {
            minDistance3D = dist3D;
            closestTarget = { kind: 'vessel', id };
          }
        }
        for (const [id, burner] of Object.entries(burners)) {
          const dx = burner.position[0] - intersectPoint.x;
          const dz = burner.position[2] - intersectPoint.z;
          const dist3D = Math.hypot(dx, dz);
          if (dist3D < Math.min(minDistance3D, 2.0)) {
            minDistance3D = dist3D;
            closestTarget = { kind: 'burner', id };
          }
        }
      }

      // 3. Fallback 2D screen projection if raycast missed plane boundary
      if (!closestTarget) {
        let minPixelDist = 130;
        for (const [id, vessel] of Object.entries(vessels)) {
          if (id.startsWith('lesson_vessel_')) continue;
          projVec.set(vessel.position[0], vessel.position[1] + 0.6, vessel.position[2]);
          projVec.project(camera);
          if (projVec.z > 1) continue;
          const screenX = ((projVec.x + 1) / 2) * rect.width + rect.left;
          const screenY = ((-projVec.y + 1) / 2) * rect.height + rect.top;
          const dist = Math.hypot(clientX - screenX, clientY - screenY);
          if (dist < minPixelDist) {
            minPixelDist = dist;
            closestTarget = { kind: 'vessel', id };
          }
        }
        for (const [id, burner] of Object.entries(burners)) {
          projVec.set(burner.position[0], burner.position[1] + 1.0, burner.position[2]);
          projVec.project(camera);
          if (projVec.z > 1) continue;
          const screenX = ((projVec.x + 1) / 2) * rect.width + rect.left;
          const screenY = ((-projVec.y + 1) / 2) * rect.height + rect.top;
          const dist = Math.hypot(clientX - screenX, clientY - screenY);
          if (dist < minPixelDist) {
            minPixelDist = dist;
            closestTarget = { kind: 'burner', id };
          }
        }
      }

      return closestTarget;
    };

    let lastHoveredKey: string | null = null;
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
      const target = getNearestDropTarget(e.clientX, e.clientY);
      const key = target ? `${target.kind}:${target.id}` : null;
      if (key !== lastHoveredKey) {
        lastHoveredKey = key;
        if (target?.kind === 'burner') {
          setHoveredBurnerId(target.id);
          setHoveredVesselId(null);
        } else if (target?.kind === 'vessel') {
          setHoveredVesselId(target.id);
          setHoveredBurnerId(null);
        } else {
          setHoveredVesselId(null);
          setHoveredBurnerId(null);
        }
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      const formula = e.dataTransfer?.getData('chemical') || useAppStore.getState().isDraggingChemical;
      if (!formula) return;

      const target = getNearestDropTarget(e.clientX, e.clientY, formula);

      if (target?.kind === 'burner') {
        applyChemicalToBurner(target.id, formula, { source: 'drop' });
      } else if (target?.kind === 'vessel') {
        const st = useAppStore.getState();
        const problem = getChemical(formula)?.type === 'solid' && stockReceiverProblem(st.vessels[target.id],'solid');
        if (problem) st.showToast(problem,'warning');
        else if (st.isDraggingChemical === formula && st.draggedPortion !== undefined) {
          if (!st.isMixing && !st.isSimulationPaused && !st.moveMode && !st.pouringChemical)
            st.triggerPour(formula, target.id, st.draggedPortion, true);
        } else setPendingDispense({ chemical: formula, targetVesselId: target.id });
      } else if (getChemical(formula)?.type === 'solid') {
        const hit = prepLanding(raycaster.ray,{}, {});
        if (hit?.kind === 'table') useAppStore.getState().placeSpecimenOnPrepBench(formula,undefined,hit.position);
      }
      lastHoveredKey = null;
      setHoveredVesselId(null);
      setHoveredBurnerId(null);
      setIsDraggingChemical(null);
    };

    const handleDragLeave = () => {
      if (lastHoveredKey !== null) {
        lastHoveredKey = null;
        setHoveredVesselId(null);
        setHoveredBurnerId(null);
      }
    };

    canvasEl.addEventListener('dragover', handleDragOver);
    canvasEl.addEventListener('drop', handleDrop);
    canvasEl.addEventListener('dragleave', handleDragLeave);

    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', refreshRect);
      window.removeEventListener('resize', refreshRect);
      canvasEl.removeEventListener('dragover', handleDragOver);
      canvasEl.removeEventListener('drop', handleDrop);
      canvasEl.removeEventListener('dragleave', handleDragLeave);
    };
  }, [camera, gl, setHoveredVesselId, setHoveredBurnerId, setPendingDispense, applyChemicalToBurner, setIsDraggingChemical]);

  return null;
}

// Interactive wrapper for apparatus pieces (stands, clamps, stoppers, troughs, hotplates)
const ApparatusInteractive = React.memo(function ApparatusInteractive({
  id,
  position,
  children
}: {
  id: string;
  position: [number, number, number];
  children: React.ReactNode;
}) {
  const isSelected = useAppStore(state => state.selectedVesselId === id);
  const isDragging = useAppStore(state => state.draggingVesselId === id);
  const moveMode = useAppStore(state => state.moveMode);
  const vessel = useAppStore(state => state.vessels[id]);
  const setSelectedVesselId = useAppStore(state => state.setSelectedVesselId);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);
  const openVesselInfo = useAppStore(state => state.openVesselInfo);

  if (!vessel) return null;
  const renderPos = isDragging ? [position[0], position[1] + 0.25, position[2]] : position;

  return (
    <group
      position={renderPos as [number, number, number]}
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
      <VesselFloorRing
        isSelected={isSelected}
        isDropTarget={false}
      />
      {children}
    </group>
  );
});

// Atomic vessel renderer that only updates when its specific vessel changes
const SceneVessel = React.memo(function SceneVessel({ id }: { id: string }) {
  const isCurrentlyPouring = useAppStore(state => state.vesselPourAnimation?.fromId === id);
  const type = useAppStore(state => state.vessels[id]?.type);
  const position = useAppStore(state => state.vessels[id]?.position);

  if (isCurrentlyPouring || !type || !position || id.startsWith('lesson_vessel_')) return null;

  if (type === 'flask') {
    return <Flask position={position} id={id} />;
  } else if (type === 'test_tube') {
    return <TestTube position={position} id={id} />;
  } else if (type === 'cylinder') {
    return <GraduatedCylinder position={position} id={id} />;
  } else if (type === 'watch_glass') {
    return <WatchGlass position={position} id={id} />;
  } else if (type === 'evaporating_dish') {
    return <EvaporatingDish position={position} id={id} />;
  } else if (type === 'crucible') {
    return <Crucible position={position} id={id} />;
  } else if (type === 'petri_dish') {
    return <PetriDish position={position} id={id} />;
  } else if (type === 'volumetric_flask') {
    return <VolumetricFlask position={position} id={id} />;
  } else if (type === 'separatory_funnel') {
    return <SeparatoryFunnel position={position} id={id} />;
  } else if (type === 'filter_funnel') {
    return <FilterFunnel position={position} id={id} />;
  } else if (type === 'mortar_pestle') {
    return <MortarPestle position={position} id={id} />;
  } else if (type === 'condenser') {
    return <LiebigCondenser position={position} id={id} />;
  } else if (type === 'test_tube_rack') {
    return <TestTubeRack position={position} id={id} />;
  } else if (type === 'wash_bottle') {
    return <WashBottle position={position} id={id} />;
  } else if (type === 'tongs') {
    return <LabTongs position={position} id={id} />;
  } else if (type === 'retort_stand') {
    return <ApparatusInteractive id={id} position={position}><RetortStand position={[0, 0, 0]} /></ApparatusInteractive>;
  } else if (type === 'retort_clamp') {
    return <ApparatusInteractive id={id} position={position}><RetortClamp position={[0, 0, 0]} /></ApparatusInteractive>;
  } else if (type === 'stopper') {
    return <ApparatusInteractive id={id} position={position}><Stopper position={[0, 0, 0]} /></ApparatusInteractive>;
  } else if (type === 'pneumatic_trough') {
    return <ApparatusInteractive id={id} position={position}><PneumaticTrough position={[0, 0, 0]} /></ApparatusInteractive>;
  } else if (type === 'hot_plate') {
    return <ApparatusInteractive id={id} position={position}><HotPlate position={[0, 0, 0]} plateId={id} /></ApparatusInteractive>;
  }
  return <Beaker position={position} id={id} />;
});

// Atomic alcohol burner renderer
const SceneBurner = React.memo(function SceneBurner({ id }: { id: string }) {
  const burner = useAppStore(state => state.burners[id]);
  if (!burner) return null;
  return (
    <AlcoholBurner 
      id={id} 
      position={burner.position} 
      isOn={burner.isOn} 
      intensity={burner.intensity || 3} 
    />
  );
});

// Capture the static laboratory once. Quality changes reuse its environment map.
const LaboratoryEnvironment = React.memo(function LaboratoryEnvironment({ resolution }: { resolution: number }) {
  const gl = useThree(state => state.gl);
  const [lost, setLost] = React.useState(() => gl.getContext().isContextLost());
  useEffect(() => {
    // Release the cube map and its light panels while the old context is lost.
    // Disposing them after restoration would delete handles in a new context.
    const suspend = () => setLost(true);
    const restore = () => setLost(false);
    gl.domElement.addEventListener('webglcontextlost', suspend);
    gl.domElement.addEventListener('webglcontextrestored', restore);
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', suspend);
      gl.domElement.removeEventListener('webglcontextrestored', restore);
    };
  }, [gl]);
  if (lost) return null;
  return (
    <Environment key={resolution} resolution={resolution} frames={1}>
      {/* Main overhead softbox */}
      <Lightformer
        form="rect"
        intensity={3.0}
        color="#fffaf0"
        position={[0, 8, 0]}
        scale={[14, 10, 1]}
        target={[0, 0, 0]}
      />
      {/* Dual longitudinal fluorescent strips for authentic glassware reflection streaks */}
      <Lightformer
        form="rect"
        intensity={2.5}
        color="#ffffff"
        position={[-8, 4, 3]}
        scale={[0.6, 8, 1]}
        rotation={[0, Math.PI / 3, 0]}
      />
      <Lightformer
        form="rect"
        intensity={2.2}
        color="#f0f9ff"
        position={[8, 4, 3]}
        scale={[0.6, 8, 1]}
        rotation={[0, -Math.PI / 3, 0]}
      />
      {/* Pale window sky light */}
      <Lightformer
        form="rect"
        intensity={1.8}
        color="#bae6fd"
        position={[-10, 6, -5]}
        scale={[8, 6, 1]}
      />
      {/* Dark zone behind camera for glassware refraction contrast */}
      <Lightformer
        form="rect"
        intensity={0.0}
        color="#020617"
        position={[0, 4, 15]}
        scale={[16, 10, 1]}
      />
    </Environment>
  );
});

function SceneEnvironmentSetup({
  tier,
  textures,
}: {
  tier: QualityTier;
  textures: THREE.Texture[];
}) {
  const { scene, gl } = useThree();
  const settings = getQualitySettings(tier);

  useEffect(() => {
    (scene as any).environmentIntensity = 0.95;
    gl.localClippingEnabled = true;
    gl.transmissionResolutionScale = settings.transmissionResolutionScale;
    const maxAniso = Math.min(tier === 'potato' ? 1 : 8, gl.capabilities.getMaxAnisotropy());
    for (const tex of textures) {
      if (tex && tex.anisotropy !== maxAniso) {
        tex.anisotropy = maxAniso;
        tex.needsUpdate = true;
      }
    }
  }, [scene, gl, settings.transmissionResolutionScale, tier, textures]);

  return null;
}

function SimulationTicker() {
  const tickSimulation = useAppStore(state => state.tickSimulation);
  const tickInstrumentRinse = useAppStore(state => state.tickInstrumentRinse);
  useFrame((_, delta) => {
    tickInstrumentRinse(delta);
    tickSimulation(delta, true);
    const state = useAppStore.getState();
    PourController.tick(delta, state.vessels as any, state.isSimulationPaused, state.timeScale);
    useSampleRecorder.getState().advance(delta, useAppStore.getState());
  }, FRAME_ORDER.chemistry);
  useFrame((_, delta) => {
    const state = useAppStore.getState();
    physicalEffectsRuntime.advance(delta, state.isSimulationPaused, state.timeScale);
  }, FRAME_ORDER.physics - 0.1);
  return null;
}


export function LabScene() {
  const pouringChemical = useAppStore(state => state.pouringChemical);
  const clearPour = useAppStore(state => state.clearPour);
  const vesselPourAnimation = useAppStore(state => state.vesselPourAnimation);
  const startVesselPourAnimation = useAppStore(state => state.startVesselPourAnimation);
  const finishVesselPourAnimation = useAppStore(state => state.finishVesselPourAnimation);

  const vesselIds = useAppStore(state => state.vesselIds);
  const burnerIds = useAppStore(state => state.burnerIds);
  const snapToGrid = useAppStore(state => state.snapToGrid);
  
  const moveMode = useAppStore(state => state.moveMode);
  const draggingVesselId = useAppStore(state => state.draggingVesselId);
  const setDraggingVesselId = useAppStore(state => state.setDraggingVesselId);
  const updateVesselPosition = useAppStore(state => state.updateVesselPosition);
  const updateBurnerPosition = useAppStore(state => state.updateBurnerPosition);
  const setNearestPourTargetId = useAppStore(state => state.setNearestPourTargetId);
  const activeTool = useAppStore(state => state.activeTool);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);
  const draggedVessel = useAppStore(state => state.draggingVesselId ? state.vessels[state.draggingVesselId] : undefined);

  const handlePointerMove = (e: any) => {
    if (!draggingVesselId) return;
    
    if (draggingVesselId.startsWith('burner')) {
      const state = useAppStore.getState();
      const burner = state.burners[draggingVesselId];
      const newBurnerPos: [number, number, number] = [e.point.x, LAB_PHYSICS.BURNER_SURFACE_Y, e.point.z];
      updateBurnerPosition(draggingVesselId, newBurnerPos);

      // If a vessel is placed on this burner, move it together smoothly
      if (burner) {
        for (const [vId, v] of Object.entries(state.vessels)) {
          const dist = Math.hypot(v.position[0] - burner.position[0], v.position[2] - burner.position[2]);
          if (dist < 0.5 && v.position[1] > 0.5) {
            const vesselType = v.type;
            const vY = newBurnerPos[1] + (vesselType === 'test_tube' ? 2.31 : 2.49);
            updateVesselPosition(vId, [newBurnerPos[0], vY, newBurnerPos[2]]);
          }
        }
      }
      return;
    }

    // Physical snapping logic
    let targetX = Math.max(-14.5, Math.min(14.5, e.point.x));
    let targetZ = Math.max(-5.5, Math.min(5.5, e.point.z));
    const placementState = useAppStore.getState();
    const dragged = placementState.vessels[draggingVesselId];
    let targetY = restingVesselHeight(dragged?.type, dragged?.capacity_ml);

    const balance = useToolDockStore.getState().positions.balance ?? instrumentHome('balance');
    const overPan = dragged && !dragged.isShattered && dragged.capacity_ml > 0
      && isPositionOnBalancePan(e.point.x, e.point.z, balance);
    if (overPan && !Object.values(placementState.vessels).some(vessel => vessel.id !== draggingVesselId
      && isVesselSupportedByBalance(vessel, balance))) {
      [targetX, targetY, targetZ] = balancePanVesselPosition(balance, dragged.type, dragged.capacity_ml);
    } else {
      // Check snapping to active alcohol burner wire gauze
      const state = placementState;
      let snapped = false;
      for (const b of Object.values(state.burners)) {
        const distToBurner = Math.hypot(e.point.x - b.position[0], e.point.z - b.position[2]);
        if (distToBurner < 0.85) {
          targetX = b.position[0];
          targetZ = b.position[2];
          const vesselType = state.vessels[draggingVesselId]?.type;
          targetY = b.position[1] + (vesselType === 'test_tube' ? 2.31 : 2.49);
          snapped = true;
          break;
        }
      }

      // Snapping filter funnel to flask/beaker neck
      const draggedType = state.vessels[draggingVesselId]?.type;
      if (!snapped && draggedType === 'filter_funnel') {
        for (const [vId, other] of Object.entries(state.vessels)) {
          if (vId !== draggingVesselId && (other.type === 'flask' || other.type === 'beaker' || other.type === 'cylinder')) {
            const distToReceiver = Math.hypot(e.point.x - other.position[0], e.point.z - other.position[2]);
            if (distToReceiver < 0.75) {
              targetX = other.position[0];
              targetZ = other.position[2];
              targetY = other.position[1] + (other.type === 'flask' ? 1.35 : 1.15);
              snapped = true;
              break;
            }
          }
        }
      }

      // Snapping test tube vertically above test tube rack
      if (!snapped && draggedType === 'test_tube') {
        for (const r of Object.values(state.vessels)) {
          if (r.type === 'test_tube_rack') {
            const distToRack = Math.hypot(e.point.x - r.position[0], e.point.z - r.position[2]);
            if (distToRack < 1.2) {
              targetY = r.position[1] + 0.45;
              break;
            }
          }
        }
      }
    }

    const currentDragPos: [number, number, number] = [targetX, targetY, targetZ];
    updateVesselPosition(draggingVesselId, currentDragPos);

    // Precise spatial pour target recognition: calculate distance to all other vessels
    const state = useAppStore.getState();
    const dropRadius = 2.0;
    let closestTargetId: string | null = null;
    let closestDistance = dropRadius;

    for (const [id, target] of Object.entries(state.vessels)) {
      if (id !== draggingVesselId) {
        const dx = target.position[0] - currentDragPos[0];
        const dz = target.position[2] - currentDragPos[2];
        const dist = Math.hypot(dx, dz);
        if (dist < closestDistance) {
          closestDistance = dist;
          closestTargetId = id;
        }
      }
    }

    setNearestPourTargetId(closestTargetId);
  };

  const handlePointerUp = () => {
    const draggingVesselId = useAppStore.getState().draggingVesselId;
    if (!draggingVesselId) return;
    
    if (draggingVesselId.startsWith('burner')) {
      setDraggingVesselId(null);
      return;
    }
    
    const state = useAppStore.getState();
    if (finishBurettePlacement(draggingVesselId)) return;
    const nearestTarget = state.nearestPourTargetId;
    const draggedVessel = state.vessels[draggingVesselId];

    // Auto-slot test tube into rack when released near rack
    if (draggedVessel && draggedVessel.type === 'test_tube') {
      for (const [rId, r] of Object.entries(state.vessels)) {
        if (r.type === 'test_tube_rack' && !(r.slottedTestTubeIds || []).includes(draggingVesselId)) {
          const distToRack = Math.hypot(draggedVessel.position[0] - r.position[0], draggedVessel.position[2] - r.position[2]);
          if (distToRack < 1.0) {
            state.placeTestTubeInRack(rId, draggingVesselId);
            break;
          }
        }
      }
    }

    // Auto-grip crucible/beaker when tongs are released directly over them
    if (draggedVessel && draggedVessel.type === 'tongs' && !draggedVessel.grippedVesselId) {
      for (const [targetVId, targetV] of Object.entries(state.vessels)) {
        if (targetVId !== draggingVesselId && (targetV.type === 'crucible' || targetV.type === 'beaker' || targetV.type === 'test_tube')) {
          const distToTarget = Math.hypot(draggedVessel.position[0] - targetV.position[0], draggedVessel.position[2] - targetV.position[2]);
          if (distToTarget < 0.75) {
            state.toggleGripWithTongs(draggingVesselId, targetVId);
            break;
          }
        }
      }
    }

    if (!state.moveMode && nearestTarget && draggedVessel && state.vessels[nearestTarget]
      && draggedVessel.volume_ml > 0 && draggedVessel.capacity_ml > 0) {
      // Trigger real-time physical pouring pipeline with zero script delay
      PourController.beginPour({
        mode: 'ASSIST',
        sourceId: draggingVesselId,
        targetId: nearestTarget
      });
    }
    
    setNearestPourTargetId(null);
    setDraggingVesselId(null);
  };

  const releaseDragRef = useRef(handlePointerUp);
  releaseDragRef.current = handlePointerUp;
  useEffect(() => {
    const release = () => releaseDragRef.current();
    const cancel = () => {
      useAppStore.getState().setDraggingVesselId(null);
      useAppStore.getState().setNearestPourTargetId(null);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', cancel);
    const unsubscribe = watchInterruption(cancel);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', cancel);
      unsubscribe();
    };
  }, []);
  

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const qualitySettings = getQualitySettings(effectiveTier);

  // Procedural environment textures
  const { map: tileMap, normal: tileNormal } = useMemo(() => getLaboratoryTileTexture(), []);
  const skyMap = useMemo(() => getSkyGradientTexture(), []);
  const sunbeamMap = useMemo(() => getSunbeamTexture(), []);
  const noiseNormalMap = useMemo(() => getBenchNormalTexture(), []);
  const safetyPosterMap = useMemo(() => getSafetyPosterTexture(), []);
  const anisotropicTextures = useMemo(
    () => [tileMap, tileNormal, noiseNormalMap, safetyPosterMap],
    [tileMap, tileNormal, noiseNormalMap, safetyPosterMap]
  );
  const envResolution = effectiveTier === 'potato' ? 128 : 256;

  const touchRecognizer = useMemo(() => new TouchGestureRecognizer({
    onTiltChange: (deltaRad) => {
      const session = PourController.getSession();
      const store = useAppStore.getState();
      const heldId = store.draggingVesselId || store.selectedVesselId;
      if (session) {
        PourController.setTilt(session.targetTilt + deltaRad);
      } else if (heldId) {
        PourController.beginPour({
          mode: 'HAND_TILT',
          sourceId: heldId,
          targetId: store.nearestPourTargetId || null
        });
        PourController.setTilt(deltaRad);
      }
    },
    onYawChange: (deltaRad) => {
      const store = useAppStore.getState();
      const heldId = store.draggingVesselId || store.selectedVesselId;
      if (heldId) {
        store.rotateVessel(heldId, deltaRad);
      }
    },
    onLiftChange: (deltaY) => {
      const store = useAppStore.getState();
      const heldId = store.draggingVesselId || store.selectedVesselId;
      const v = heldId ? store.vessels[heldId] : null;
      if (v && heldId) {
        const newLift = clampLift(v.type, v.position[1] + deltaY);
        store.updateVesselPosition(heldId, [v.position[0], newLift, v.position[2]]);
      }
    },
    onLongPress: (x, y) => {
      const store = useAppStore.getState();
      if (store.draggingVesselId) {
        store.setDraggingVesselId(null);
      } else if (store.selectedVesselId) {
        store.setDraggingVesselId(store.selectedVesselId);
      }
    },
    onDoubleTap: (x, y) => {
      const store = useAppStore.getState();
      const targetId = store.hoveredVesselId || store.selectedVesselId;
      if (targetId) {
        openRadialMenu(x, y, targetId);
      }
    }
  }), []);

  useEffect(() => {
    const reset = () => touchRecognizer.cancel();
    window.addEventListener('blur', reset);
    return () => { reset(); window.removeEventListener('blur', reset); };
  }, [touchRecognizer]);

  const containerRef = useRef<HTMLDivElement>(null);
  const renderDpr = useRenderDpr(containerRef, effectiveTier);

  // Non-passive wheel listener for smooth parameter adjustment & camera zoom without warnings
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      wheelRouter.handleWheel(e);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Middle-mouse button click (auxclick / wheel button):
  // When 2 vessels are close to each other, clicking middle mouse locks/unlocks camera to allow wheel tilting without zooming
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 1) { // Middle mouse wheel button
        const store = useAppStore.getState();
        const targetId = store.nearestPourTargetId;
        const sourceId = store.draggingVesselId || store.selectedVesselId;

        if (sourceId && targetId && sourceId !== targetId) {
          e.preventDefault();
          const nextLocked = !store.isPourTiltLocked;
          store.setPourTiltLocked(nextLocked);
          if (nextLocked) {
            PourController.beginPour({
              mode: 'HAND_TILT',
              sourceId,
              targetId
            });
            store.showToast(
              store.language === 'en'
                ? '🔒 Camera locked — Scroll mouse wheel to tilt & pour'
                : '🔒 Đã khóa góc nhìn — Lăn chuột để nghiêng bình rót',
              'info'
            );
          } else {
            const session = PourController.getSession();
            if (session) {
              PourController.setTilt(0);
            }
            store.showToast(
              store.language === 'en' ? '🔓 Camera unlocked' : '🔓 Đã mở khóa góc nhìn',
              'info'
            );
          }
        }
      }
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Passively pre-warm WebAudio on first user gesture to prevent audio init stalls during pouring/dropping
  useEffect(() => {
    const warmAudio = () => {
      labSound.warmup();
      window.removeEventListener('pointerdown', warmAudio);
      window.removeEventListener('keydown', warmAudio);
    };
    window.addEventListener('pointerdown', warmAudio, { passive: true });
    window.addEventListener('keydown', warmAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', warmAudio);
      window.removeEventListener('keydown', warmAudio);
    };
  }, []);

  return (
    <div 
      ref={containerRef}
      className="w-full h-full relative z-10 select-none" 
      onContextMenu={(e) => e.preventDefault()}
      onTouchStart={(e) => touchRecognizer.handleTouchStart(e.nativeEvent)}
      onTouchMove={(e) => touchRecognizer.handleTouchMove(e.nativeEvent)}
      onTouchCancel={() => touchRecognizer.cancel()}
      onTouchEnd={(e) => touchRecognizer.handleTouchEnd(e.nativeEvent)}
    >
      {/* Non-intrusive lightweight FPS Performance HUD */}
      <PerformanceHUD />

      <Canvas 
        shadows={qualitySettings.shadowBudget > 0 ? true : false}
        dpr={renderDpr}
        camera={{ position: [0, 5.2, 12], fov: 45, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          stencil: false,
        }}
        onCreated={({ gl }) => {
          // Disable synchronous gl.getProgramInfoLog/getShaderInfoLog pipeline flushes
          // so ANGLE/D3D11 compiles shaders asynchronously without 1-3.5s main-thread freezes.
          gl.debug.checkShaderErrors = import.meta.env.DEV || new URLSearchParams(location.search).has('debugShaders');
          const context = gl.getContext();
          const extension = context.getExtension('WEBGL_debug_renderer_info');
          if (extension) {
            useQualityStore.getState().configureRenderer(String(context.getParameter(extension.UNMASKED_RENDERER_WEBGL)));
          }
          gl.localClippingEnabled = true;
        }}
        onPointerMissed={(e) => {
          if (e.type === 'click') {
            useAppStore.getState().setSelectedVesselId(null);
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <React.Suspense fallback={null}>
        <SceneEnvironmentSetup tier={effectiveTier} textures={anisotropicTextures} />
        <ShadowMapUpdater />
        <ShaderPrewarmer />
        <PhysicsScene />
        <StockMechanicsScene />
        <RenderActivity />

        {/* Procedural Laboratory Environment with fluorescent tube reflections */}
        <LaboratoryEnvironment resolution={envResolution} />

        {/* Directional & shadow illumination - Pure Clean Laboratory Lighting */}
        <ambientLight intensity={0.48} color="#f8fafc" />
        <directionalLight 
          position={[6, 14, 7]} 
          intensity={2.05}
          castShadow={qualitySettings.shadowBudget > 0} 
          shadow-mapSize-width={qualitySettings.shadowBudget > 0 ? qualitySettings.shadowBudget : 512} 
          shadow-mapSize-height={qualitySettings.shadowBudget > 0 ? qualitySettings.shadowBudget : 512} 
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={11}
          shadow-camera-bottom={-11}
          shadow-camera-near={2}
          shadow-camera-far={30}
          shadow-bias={-0.00025}
          shadow-normalBias={0.018}
          shadow-radius={2}
          color="#ffffff"
        />
        {/* Soft balanced laboratory fill lights */}
        <pointLight position={[-6, 7, 5]} intensity={0.4} color="#f1f5f9" />
        <pointLight position={[6, 6, -3]} intensity={0.35} color="#f1f5f9" />
        
        {/* Invisible Drag Interaction Plane */}
        {(moveMode || !!draggingVesselId) && (
          <mesh 
            rotation={[-Math.PI / 2, 0, 0]} 
            position={[0, LAB_GEOMETRY.defaultVesselOrigin_scene, 0]} 
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        )}

        {/* High-Contrast Realistic Matte Slate Laboratory Workbench (Bàn thí nghiệm màu đen xám chống hóa chất chuẩn) */}
        <group position={[0, LAB_GEOMETRY.tableTop_scene - LAB_GEOMETRY.tableThickness_scene / 2, 0]}>
          {/* Main Worktop Slab: Solid Chemical-Resistant Dark Slate Epoxy Resin */}
          <mesh
            name="workbench-top"
            receiveShadow
            position={[0, 0, 0]}
            onPointerDown={(e) => {
              const state = useAppStore.getState();
              if (state.activeTool === 'sponge') {
                // InteractiveSponge owns this gesture once at the canvas boundary.
                return;
              }
              // Click on empty workbench clears vessel selection
              if (!state.draggingVesselId && !state.moveMode) {
                state.setSelectedVesselId(null);
              }
            }}
          >
            <boxGeometry args={[LAB_GEOMETRY.tableHalfWidth_scene * 2, LAB_GEOMETRY.tableThickness_scene, LAB_GEOMETRY.tableHalfDepth_scene * 2]} />
            {/* Authentic Non-glare Monochromatic Chemical-Resistant Solid Phenolic Resin Workbench Top */}
            {effectiveTier === 'potato' ? <SlateSurface /> : <meshStandardMaterial
              color="#1e293b" 
              roughness={0.34}
              metalness={0.08}
              normalMap={noiseNormalMap}
              normalScale={BENCH_NORMAL_SCALE}
              envMapIntensity={0.55}
            />}
          </mesh>
          {/* Front Protective Stainless Steel Edge Trim */}
          <mesh position={[0, 0, 6.78]} raycast={NOOP_RAYCAST}>
            <boxGeometry args={[32, 0.38, 0.08]} />
            <meshPhysicalMaterial color="#475569" roughness={0.25} metalness={0.8} clearcoat={0.3} />
          </mesh>
          {/* Under-counter Clean Laboratory Cabinetry */}
          <mesh position={[0, CABINET_CENTER_Y_SCENE + 1.35, -0.2]} receiveShadow raycast={NOOP_RAYCAST}>
            <boxGeometry args={[31.6, CABINET_HEIGHT_SCENE, 12.8]} />
            <meshStandardMaterial color="#182230" roughness={0.45} metalness={0.15} />
          </mesh>
          {/* Cabinet Handles with authentic metallic highlight */}
          {[-10, -5, 0, 5, 10].map((xOffset, idx) => (
            <group key={idx} position={[xOffset, -1.8, 6.22]}>
              <mesh position={[0, 0.4, 0.04]} raycast={NOOP_RAYCAST}>
                <boxGeometry args={[1.2, 0.1, 0.08]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Snap-to-Grid visual guide on table */}
        {snapToGrid && (
          <group position={[0, LAB_GEOMETRY.tableTop_scene + 0.015, 0]}>
            <Grid 
              args={[30, 12]} 
              cellSize={0.5} 
              cellThickness={0.8} 
              cellColor="#cbd5e1" 
              sectionSize={2.0} 
              sectionThickness={1.4} 
              sectionColor="#f59e0b" 
              fadeDistance={25} 
            />
          </group>
        )}
        
        {/* Bright Background Walls & Lab Decor */}
        <group position={[0, 0, -7]}>
          <mesh position={[0, 8, 0]} receiveShadow raycast={NOOP_RAYCAST}>
            <planeGeometry args={[44, 20]} />
            {effectiveTier === 'potato' ? <meshBasicMaterial color="#cbd4dd" map={tileMap} toneMapped={false}/> : <meshStandardMaterial
              map={tileMap} 
              normalMap={tileNormal}
              normalScale={TILE_NORMAL_SCALE}
              roughness={0.3}
              metalness={0.04}
              envMapIntensity={0.7}
            />}
          </mesh>
          
          {/* Laboratory Window with bright sunny sky gradient and open perimeter frame */}
          <group position={[-9, 5.2, 0.08]}>
            <mesh position={[0, 0, 0.01]} raycast={NOOP_RAYCAST}>
              <planeGeometry args={[7.2, 5.2]} />
              <meshBasicMaterial map={skyMap} toneMapped={false} />
            </mesh>
            {/* Window Perimeter Aluminum Frame (4 open border bars so sky pane shines through) */}
            <mesh position={[0, 2.66, 0.07]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[7.56, 0.16, 0.14]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.32} metalness={0.68} />
            </mesh>
            <mesh position={[0, -2.66, 0.10]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[7.64, 0.18, 0.22]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.55} />
            </mesh>
            <mesh position={[-3.68, 0, 0.07]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.16, 5.44, 0.14]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.32} metalness={0.68} />
            </mesh>
            <mesh position={[3.68, 0, 0.07]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.16, 5.44, 0.14]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.32} metalness={0.68} />
            </mesh>
            {/* Window Cross Muntins */}
            <mesh position={[0, 0, 0.06]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.08, 5.2, 0.08]} />
              <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0, 0.06]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[7.2, 0.08, 0.08]} />
              <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
            </mesh>
          </group>

          {/* Safety & GHS Standards Poster */}
          <group position={[6.5, 2.8, 0.08]}>
            <mesh position={[0, 0, 0.01]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[2.95, 3.62, 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.036]} raycast={NOOP_RAYCAST}>
              <planeGeometry args={[2.78, 3.45]} />
              <meshStandardMaterial map={safetyPosterMap} roughness={0.45} metalness={0.02} />
            </mesh>
          </group>

          {/* Wall Baseboard Trim */}
          <mesh position={[0, -1.0, 0.1]} receiveShadow raycast={NOOP_RAYCAST}>
            <boxGeometry args={[44, 0.4, 0.2]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
          </mesh>
        </group>
        
        {/* Reagent Shelf */}
        <mesh position={[0, LAB_GEOMETRY.floor_scene, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={NOOP_RAYCAST}>
          <planeGeometry args={[80, 80]} />
          {effectiveTier === 'potato' ? <meshBasicMaterial color="#bcc6cf"/> : <meshStandardMaterial color="#d5dce4" roughness={0.85} />}
        </mesh>
        <mesh position={[-9, 2.2, -6.0]} receiveShadow raycast={NOOP_RAYCAST}>
          <boxGeometry args={[7.5, 0.2, 1.2]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.4} />
        </mesh>
        
        {/* Reagent Shelf Stock Bottles with Authentic GHS Labels */}
        <Bottle position={[-11.5, 2.9, -6.0]} color="#ffffff" formula="HCl (dil)" name="Hydrochloric Acid 1 M" hazard="corrosive" />
        <Bottle position={[-10.3, 2.9, -6.0]} color="#ffffff" formula="NaOH" name="Sodium Hydroxide 1 M" hazard="corrosive" />
        <Bottle position={[-9.1, 2.9, -6.0]} color="#2563eb" formula="CuSO4" name="Copper Sulfate 0.5 M" hazard="toxic" />
        <Bottle position={[-7.9, 2.9, -6.0]} color="#ffffff" formula="KI" name="Potassium Iodide 0.5 M" hazard="safe" />
        <Bottle position={[-6.7, 2.9, -6.0]} color="#ffffff" formula="C2H5OH" name="Ethanol 96%" hazard="flammable" />
        <Bottle position={[-5.5, 2.9, -6.0]} color="#ffffff" formula="HNO3 (conc)" name="Nitric Acid 68%" hazard="oxidizer" isAmber />

        {/* Digital Analytical Balance */}
        <DigitalBalance position={[7.5, -1.175, -2.5]} publishReadings />

        {/* Burette Apparatus */}
        <BuretteApparatus />
        <BuretteTargets/>

        {/* 3D Bench Solid Cutting & Shaping Station */}
        <SpecimenPrepStation />

        {/* Persistent 3D Interactive Gas Delivery Tubes & Pressurized Cylinders */}
        <GasDeliveryTubeRenderer />

        {effectiveTier === 'potato' && <BenchContacts />}
        {qualitySettings.shadowBudget >= 512 && (
          <ContactShadows resolution={qualitySettings.shadowBudget} />
        )}
        
        {/* Realistic Workbench Spills & Overflows */}
        <WorkbenchSpills />
        {/* Procedural Glass Shards & Fracture Pool */}
        <ShardsRenderer />
        
        {/* Standard Laboratory Alcohol Burners (Đèn cồn thí nghiệm chuẩn) */}
        {burnerIds.map(bId => (
          <SceneBurner key={bId} id={bId} />
        ))}

        {/* Dynamic Interactive Vessels */}
        <BenchTorch />
        {vesselIds.map(id => (
          <SceneVessel key={id} id={id} />
        ))}

        {/* Stylized Hand Rig & Grip Pivot Indicator */}
        {draggingVesselId && draggedVessel && (
          <HandRig
            position={draggedVessel.position}
            visible={true}
            gripKind={getVesselGripSpec(draggedVessel.type).preferred}
            tiltAngle={PourController.getSession()?.sourceId === draggingVesselId ? (PourController.getSession()?.tilt || 0) : 0}
          />
        )}

        {/* Handheld Interactive Physical Laboratory Tools */}
        <InteractivePipette />
        {activeTool==='pipette' && <PipetteTargets/>}
        <InteractiveStirringRod />
        {activeTool==='stirring_rod' && <RodTargets/>}
        <InteractiveThermometer publishReadings />
        <InteractivePhMeter publishReadings />
        <InteractiveSpatula />
        <InstrumentRinseAnimation />

        {activeTool === 'sponge' && (
          <InteractiveSponge />
        )}
        
        {/* Chemical Bottle/Dropper/Gas Cylinder Delivery Animation */}
        {pouringChemical?.type === 'gas' ? (
          <GasDeliveryAnimation
            key={pouringChemical.id}
            doseId={pouringChemical.id}
            chemical={pouringChemical.chemical}
            targetId={pouringChemical.targetId}
            amount={pouringChemical.amount}
            onComplete={() => clearPour(pouringChemical.id)}
          />
        ) : pouringChemical?.chemical === 'Na' && pouringChemical.source?.kind !== 'spatula' ? (
          <SodiumDoseAnimation key={pouringChemical.id} doseId={pouringChemical.id} targetId={pouringChemical.targetId}
            amount={pouringChemical.amount} onComplete={() => clearPour(pouringChemical.id)} />
        ) : pouringChemical && (
          <AddingAnimation 
            key={pouringChemical.id}
            doseId={pouringChemical.id}
            chemical={pouringChemical.chemical} 
            targetId={pouringChemical.targetId} 
            amount={pouringChemical.amount}
            onComplete={() => clearPour(pouringChemical.id)}
          />
        )}

        {/* Inter-Vessel Pouring Animation */}
        {vesselPourAnimation && (
          <VesselPourAnimation 
            fromId={vesselPourAnimation.fromId} 
            toId={vesselPourAnimation.toId} 
            onComplete={finishVesselPourAnimation} 
          />
        )}
        
        {/* Camera Controls for Rotate, Zoom, and Pan */}
        <CameraControls 
          enableRotate={true} 
          enableZoom={true} 
          enablePan={true} 
        />
        <DragDropRaycaster />
        <TourVesselFocus />
        <SimulationTicker />
        <LessonScene />
        <FrameTelemetry />
        <PhysicalStreamRenderer />
        <SimulationDebugGizmos />
        <VfxDirector />
        <PostFX />
        </React.Suspense>
      </Canvas>
      <BuretteControls/>
      {activeTool==='pipette' && <PipettePalette/>}
      {activeTool==='stirring_rod' && <RodPalette/>}
    </div>
  );
}
