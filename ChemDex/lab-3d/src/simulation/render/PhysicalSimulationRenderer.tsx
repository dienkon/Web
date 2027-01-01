import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SimulationEngine } from '../core/SimulationEngine';
import { FRAME_ORDER } from '../core/frameOrder';
import { freePrecipitateCohorts } from '../../science/freePrecipitateCohorts';
import { SedimentMesh } from './SedimentMesh';
import { getBubbleSpriteTexture, getSoftParticleTexture } from '../../vfx/textures';
import { useQualityStore } from '../../vfx/quality';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from './VesselVisualContext';
import { PrecipitateParticleLayer } from './PrecipitateParticleLayer';
import { vesselAgitation } from '../../science/stirring';
import { createInstancedMistMaterial, mistParticleAppearance } from './mistAppearance';
import { physicalEffectsRuntime } from '../core/PhysicalEffectsRuntime';
import { bubbleOpacity, withParticleOpacity } from './particleAppearance';
import { activePrecipitateVessels, precipitateSceneBudget } from './precipitateBudget';
import { studioProgramForReaction } from '../../engine/studioProgram';
import { reactionBubbleRate } from '../../vfx/gasVisualState';
import { NOOP_RAYCAST } from '../../utils/raycast';


export interface PhysicalSimulationRendererProps {
  vesselId: string;
  baseY: number;
  mouthY: number;
  radius: number;
  mouthRadius: number;
  color?: string;
  reactionPrecipitateActive?: boolean;
  reactionPrecipitateSubstance?: string;
  agitationOverride?: number; // Explicit carrier forcing for controlled specimen comparisons
}

export const PhysicalSimulationRenderer = React.memo(function PhysicalSimulationRenderer({
  vesselId,
  baseY,
  mouthY,
  radius,
  mouthRadius,
  color = '#ffffff',
  reactionPrecipitateActive = false,
  reactionPrecipitateSubstance,
  agitationOverride,
}: PhysicalSimulationRendererProps) {
  const runtime = useVesselVisualRuntime(), store = useVesselVisualStore();
  const external = runtime?.externallyStepped ?? false;
  const componentSignature = useVesselVisualState(state => {
    const vessel = state.vessels[vesselId];
    if (!vessel) return '';
    const active = reactionPrecipitateSubstance || vessel.precipitateSubstance;
    const cohorts = freePrecipitateCohorts(vessel, active);
    if (!cohorts.length) return '';
    let sig = '';
    for (let i = 0; i < cohorts.length; i++) {
      const c = cohorts[i];
      if (i > 0) sig += '\u0001';
      sig += `${c.key}\u0002${c.formula}\u0002${c.formation ?? ''}`;
    }
    return sig;
  });
  const components = useMemo<[string, string, string | null][]>(() => {
    if (!componentSignature) return [];
    return componentSignature.split('\u0001').map(part => {
      const [key, formula, formation] = part.split('\u0002');
      return [key, formula, formation || null];
    });
  }, [componentSignature]);
  const effectiveTier = useQualityStore((state) => state.effectiveTier);
  const mgr = useMemo(() => runtime?.manager ?? SimulationEngine.getManager(vesselId, effectiveTier), [runtime?.manager, vesselId, effectiveTier]);
  const activePrecipitates = useVesselVisualState(state => activePrecipitateVessels(state.vessels));
  const budget = precipitateSceneBudget(effectiveTier, activePrecipitates);
  const precipitateBudget = Math.max(components.length, budget.physical);
  useEffect(() => { if (!external) mgr.setPrecipitateBudget(precipitateBudget); }, [mgr, precipitateBudget, external]);

  const bubbleMeshRef = useRef<THREE.InstancedMesh>(null);
  const evaporationMeshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const bubbleTexture = useMemo(() => getBubbleSpriteTexture(128), []);
  const vaporTexture = useMemo(() => getSoftParticleTexture(128), []);
  const vaporGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.setAttribute('aMistOpacity', new THREE.InstancedBufferAttribute(new Float32Array(mgr.evaporationSystem.maxParticles), 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aMistStructure', new THREE.InstancedBufferAttribute(new Float32Array(mgr.evaporationSystem.maxParticles * 2), 2).setUsage(THREE.DynamicDrawUsage));
    return geometry;
  }, [mgr]);
  const vaporMaterial = useMemo(() => createInstancedMistMaterial(vaporTexture), [vaporTexture]);
  const bubbleGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.setAttribute('aParticleOpacity', new THREE.InstancedBufferAttribute(new Float32Array(mgr.boilingSystem.maxBubbles), 1).setUsage(THREE.DynamicDrawUsage));
    return geometry;
  }, [mgr]);
  const bubbleTint = useMemo(() => {
    const base = new THREE.Color('#f8fafc');
    if (!color || color.toLowerCase() === '#ffffff' || color.toLowerCase() === '#f8fafc') return base;
    // Real gas bubbles remain bright via total internal reflection, picking up only a subtle tint from colored gases (NO2, Cl2)
    return base.lerp(new THREE.Color(color), 0.32);
  }, [color]);
  const bubbleMaterial = useMemo(() => withParticleOpacity(new THREE.MeshBasicMaterial({
    map: bubbleTexture, color: bubbleTint, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide,
  })), [bubbleTexture, bubbleTint]);
  useEffect(() => () => { bubbleGeometry.dispose(); }, [bubbleGeometry]);
  useEffect(() => () => { bubbleMaterial.dispose(); }, [bubbleMaterial]);
  useEffect(() => () => { vaporGeometry.dispose(); }, [vaporGeometry]);
  useEffect(() => () => { vaporMaterial.dispose(); }, [vaporMaterial]);

  const scratchPos = useMemo(() => new THREE.Vector3(), []);
  const scratchScale = useMemo(() => new THREE.Vector3(), []);
  const scratchQuat = useMemo(() => new THREE.Quaternion(), []);
  const inverseBodyQuat = useMemo(() => new THREE.Quaternion(), []);
  const scratchMat4 = useMemo(() => new THREE.Matrix4(), []);
  const bodyMatrix = useMemo(() => new THREE.Matrix4(), []);
  const bodyRotation = useMemo(() => new THREE.Matrix4(), []);
  const forcing = useRef({ agitationOverride, reactionPrecipitateActive, reactionPrecipitateSubstance });
  forcing.current = { agitationOverride, reactionPrecipitateActive, reactionPrecipitateSubstance };
  useEffect(() => {
    if (external) return;
    return physicalEffectsRuntime.register(vesselId, dt => {
      const app = store.getState(), vessel = app.vessels[vesselId];
      if (!vessel || vessel.isShattered) return;
      groupRef.current?.updateWorldMatrix(true, false);
      const f = forcing.current;
      mgr.step(vessel, dt, {
        bodyMatrixWorld: groupRef.current?.matrixWorld.elements,
        thermalStateAuthoritative: true,
        liquidMotionAuthoritative: f.agitationOverride === undefined,
        heatPower_W: vessel.thermalHeatingPower_W ?? 0,
        agitation: f.agitationOverride === undefined ? vesselAgitation(vessel, app) : f.agitationOverride,
        reactionGasRate: reactionBubbleRate(vessel, app.activeKinetics[vesselId]),
        // An instant dose may already have consumed the entire solid surface.
        reactionProgram: app.activeKinetics[vesselId]?.contactGas_mol ? undefined :
          app.activeKinetics[vesselId]?.program ?? studioProgramForReaction(
          app.activeKinetics[vesselId]?.reactionId ?? vessel.lastReactionId ?? vessel.studioProgramId ?? ''),
        reactionPrecipitateActive: f.reactionPrecipitateActive,
        reactionPrecipitateSubstance: f.reactionPrecipitateSubstance,
      });
    });
  }, [mgr, vesselId, store, external]);

  // Initialize all instanced matrices to scale 0 at (0, -9999, 0)
  const zeroInstances = (mesh: THREE.InstancedMesh | null, maxCount: number) => {
    if (!mesh) return;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    scratchPos.set(0, -9999, 0);
    scratchScale.set(0, 0, 0);
    scratchQuat.identity();
    scratchMat4.compose(scratchPos, scratchQuat, scratchScale);
    for (let i = 0; i < maxCount; i++) {
      mesh.setMatrixAt(i, scratchMat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = false;
  };

  useEffect(() => {
    zeroInstances(bubbleMeshRef.current, mgr.boilingSystem.maxBubbles);
    zeroInstances(evaporationMeshRef.current, mgr.evaporationSystem.maxParticles);

    return () => {
      // A renderer may remount when quality/canvas settings change. The sample
      // still owns its population history; only removing the vessel retires it.
      if (external) return;
      const live = store.getState().vessels[vesselId];
      if (!live) SimulationEngine.removeManager(vesselId);
      else if (live.isShattered) mgr.reset();
    };
  }, [mgr, vesselId, store, external]);

  useFrame((state) => {
    const vessel = store.getState().vessels[vesselId];
    if (!vessel || vessel.isShattered || (vessel.volume_ml ?? 0) <= 0.2) {
      if (vessel?.isShattered && !external) mgr.reset();
      if (bubbleMeshRef.current?.visible) bubbleMeshRef.current.visible = false;
      if (evaporationMeshRef.current?.visible) evaporationMeshRef.current.visible = false;
      if (!vessel || vessel.isShattered) return;
    }

    groupRef.current?.updateWorldMatrix(true, false);
    if (groupRef.current) bodyMatrix.copy(groupRef.current.matrixWorld);
    inverseBodyQuat.setFromRotationMatrix(bodyRotation.extractRotation(bodyMatrix)).invert();

    if (!external) mgr.syncLiquidMotion(vessel, undefined, true, forcing.current.agitationOverride === undefined);

    // Quantitative steps ran in PhysicalEffectsRuntime before this upload.

    const cam = state.camera;

    // 1. UPDATE PHYSICAL BUBBLES
    if (bubbleMeshRef.current) {
      const bList = mgr.boilingSystem.bubbles;
      if (bList.length === 0) {
        bubbleMeshRef.current.count = 0;
        if (bubbleMeshRef.current.visible) {
          bubbleMeshRef.current.visible = false;
        }
      } else {
        bubbleMeshRef.current.visible = true;
        const bCount = Math.min(bList.length, mgr.boilingSystem.maxBubbles);
        bubbleMeshRef.current.count = bCount;
        const bubbleOpacityAttr = bubbleGeometry.getAttribute('aParticleOpacity') as THREE.InstancedBufferAttribute;
        const bubbleOpacityArr = bubbleOpacityAttr.array as Float32Array;
        scratchQuat.copy(inverseBodyQuat).multiply(cam.quaternion);
        for (let i = 0; i < bCount; i++) {
          const b = bList[i];
          bubbleOpacityArr[i] = bubbleOpacity(b);
          scratchPos.set(b.x, b.y, b.z);

          // Volume-preserving oblate spheroidal deformation
          const ar = Math.max(0.5, Math.min(1.2, b.aspectRatio));
          const radY = b.radius * Math.pow(ar, 2 / 3);
          const radH = b.radius / Math.pow(ar, 1 / 3);
          // Keep a readable rim on subpixel gas packets at the normal bench zoom.
          const diameter = b.source === 'reaction'
            ? Math.max(2, Math.min(7, .075 / Math.max(b.radius, 1e-6))) : 2;
          scratchScale.set(radH * diameter, radY * diameter, radH * diameter);

          scratchMat4.compose(scratchPos, scratchQuat, scratchScale);
          bubbleMeshRef.current.setMatrixAt(i, scratchMat4);
        }
        bubbleMeshRef.current.instanceMatrix.needsUpdate = true;
        bubbleMeshRef.current.instanceMatrix.clearUpdateRanges();
        bubbleMeshRef.current.instanceMatrix.addUpdateRange(0, bCount * 16);
        bubbleOpacityAttr.clearUpdateRanges();
        bubbleOpacityAttr.addUpdateRange(0, bCount);
        bubbleOpacityAttr.needsUpdate = true;
      }
    }

    // 3. UPDATE PHYSICAL EVAPORATION VAPOR
    if (evaporationMeshRef.current) {
      // Mist particles already live in world space once emitted. Cancel the
      // container transform while retaining the same React ownership/lifecycle.
      const eList = mgr.evaporationSystem.particles;
      if (eList.length === 0) {
        evaporationMeshRef.current.count = 0;
        if (evaporationMeshRef.current.visible) {
          evaporationMeshRef.current.visible = false;
        }
      } else {
        if (bodyMatrix) evaporationMeshRef.current.matrix.copy(bodyMatrix).invert();
        evaporationMeshRef.current.updateWorldMatrix(false, false);
        evaporationMeshRef.current.visible = true;
        const eCount = Math.min(eList.length, mgr.evaporationSystem.maxParticles);
        evaporationMeshRef.current.count = eCount;
        const mistOpacityAttr = vaporGeometry.getAttribute('aMistOpacity') as THREE.InstancedBufferAttribute;
        const mistStructAttr = vaporGeometry.getAttribute('aMistStructure') as THREE.InstancedBufferAttribute;
        const mistOpacityArr = mistOpacityAttr.array as Float32Array;
        const mistStructArr = mistStructAttr.array as Float32Array;
        scratchQuat.copy(cam.quaternion);
        for (let i = 0; i < eCount; i++) {
          const e = eList[i];
          scratchPos.set(e.x, e.y, e.z);
          const appearance = mistParticleAppearance(e);
          scratchScale.setScalar(appearance.diameter);
          mistOpacityArr[i] = appearance.opacity;
          mistStructArr[i * 2] = e.curlSeed;
          mistStructArr[i * 2 + 1] = e.age;

          scratchMat4.compose(scratchPos, scratchQuat, scratchScale);
          evaporationMeshRef.current.setMatrixAt(i, scratchMat4);
        }
        evaporationMeshRef.current.instanceMatrix.needsUpdate = true;
        evaporationMeshRef.current.instanceMatrix.clearUpdateRanges();
        evaporationMeshRef.current.instanceMatrix.addUpdateRange(0, eCount * 16);
        mistOpacityAttr.clearUpdateRanges();
        mistOpacityAttr.addUpdateRange(0, eCount);
        mistStructAttr.clearUpdateRanges();
        mistStructAttr.addUpdateRange(0, eCount * 2);
        mistOpacityAttr.needsUpdate = true;
        mistStructAttr.needsUpdate = true;
      }
    }
  }, FRAME_ORDER.physics);

  const readOpticalCohorts = React.useCallback(() => [...mgr.precipitationSystems.values()].map(system => ({
    mass_g: system.sedimentBed.amount_g, profile: system.profile })), [mgr]);

  return (
    <group ref={groupRef} name={`physical_sim_${vesselId}`}>
      {/* 1. Boiling Bubbles InstancedMesh */}
      <instancedMesh
        ref={bubbleMeshRef}
        name={`physical_bubbles_${vesselId}`}
        args={[undefined, undefined, mgr.boilingSystem.maxBubbles]}
        geometry={bubbleGeometry}
        material={bubbleMaterial}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={5}
        visible={false}
      />

      {components.map(([cohortKey, formula, formation], index) => <PrecipitateParticleLayer key={cohortKey} vesselId={vesselId} formula={formula} cohortKey={cohortKey}
        system={mgr.getPrecipitationSystem(formula, formation ?? undefined)} formation={formation ?? undefined}
        capacity={Math.floor(budget.visible / Math.max(1, components.length))
          + (index < budget.visible % Math.max(1, components.length) ? 1 : 0)} />)}

      {/* 3. Bottom Sediment Bed Mesh */}
      <SedimentMesh
        vesselId={vesselId}
        baseY={baseY}
        radius={radius}
        sedimentBed={mgr.sedimentBed}
        readOpticalCohorts={readOpticalCohorts}
      />

      {/* 4. Surface Evaporation Vapor InstancedMesh */}
      <instancedMesh
        ref={evaporationMeshRef}
        name={`physical_mist_${vesselId}`}
        matrixAutoUpdate={false}
        args={[undefined, undefined, mgr.evaporationSystem.maxParticles]}
        geometry={vaporGeometry}
        material={vaporMaterial}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={6}
        visible={false}
      />
    </group>
  );
});
