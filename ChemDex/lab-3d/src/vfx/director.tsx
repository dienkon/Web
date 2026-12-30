import { simulationFrameDt } from '../core/clock';
import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';
import { isSodiumWaterReaction, sodiumMetalMass } from '../science/sodiumWater';
import { sodiumWaterGasMolesPerSecond } from '../engine/sodiumWaterPlan';
import { vesselLiquidSurfaceY, vesselWorldLiquidSurfaceY } from '../science/vesselGeometry';
import { getVesselProfile, getWorldVesselProfile } from '../pour/physics/profiles';
import { METERS_PER_SCENE_UNIT } from '../science/sceneUnits';
import { VesselEffectsFrame } from '../simulation/render/VesselEffectsFrame';
import { vfxBus } from './bus';
import { getReactionVfxRecipe, sampleRecipeProgress, ReactionVfxRecipe } from './recipes/reactionVfx';
import { getGenericVfxRecipe } from './recipes/generic';
import { GasClouds, Sparks, Splash, AcidSplatter } from './particles';
import { PhysicalSimulationRenderer } from '../simulation/render/PhysicalSimulationRenderer';
import { canStirVessel, inversionAgitation, stirringTarget, vesselAgitation } from '../science/stirring';
import { labSound } from '../utils/audio';
import { reactionSimulationEngine } from './reactions/ReactionSimulationEngine';
import { programPlayer } from './programs/player/ProgramPlayer';
import { LedgerView } from './catalog/types';
import { resolveReactionEmission, reactionIsEmitting } from './reactionActivity';
import { buildProgramLedgerView, programAppearanceChanges } from './programs/player/authoritativeView';
import { metalAcidProgressRate, metalAcidMaximumExtent } from '../engine/metalAcidPlan';
import { waterVisualState } from './waterVisualState';
import { SimulationEngine } from '../simulation/core/SimulationEngine';
import { gasPacketRate, gasVisualState } from './gasVisualState';
import { LAB_PHYSICS } from '../engine/interactionEngine';
import { precipitateComponents } from '../science/precipitateInventory';
import { SharedVesselTransientEffects } from './SharedVesselTransientEffects';
import { decayVesselVisualChannels, clearVesselVisualChannels, updateVesselVisualChannels } from './visualChannels';
import { computeSubstanceOpticalSignature } from './substanceReactionEffects';
import { getEquationVisualProfile } from './equationVisualProfiles';
import { pourContactRemaining } from '../science/pourContactActivity';
import { detectDissolutionPlumeState } from '../components/three/DissolutionPlumeLayer';
import { NOOP_RAYCAST } from '../utils/raycast';

// Expanding shockwave ripple on table surface
interface ShockwaveSlot {
  active: boolean;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

export const VfxDirector = React.memo(function VfxDirector() {
  // Structural subscription: only re-render VfxDirector when a vessel's mount/VFX-layer topology
  // actually changes, avoiding 20–60 Hz React reconciliation storms during reaction ticks.
  const vfxTopologyKey = useAppStore((state) => {
    let key = `${state.pourEpoch}|${state.manualRodId ?? ""}|${state.stirringVesselId ?? ''}|${state.activeTool}|${state.selectedVesselId ?? ''}|${state.isSimulationPaused ? 1 : 0}|`;
    for (const id of state.vesselIds) {
      if (id.startsWith('lesson_vessel_')) continue;
      const v = state.vessels[id];
      if (!v) continue;
      const kin = state.activeKinetics[id];
      const mgr = SimulationEngine.findManager(id);
      const hasPrecip = v.volume_ml > 0.05 && (v.hasPrecipitate || (v.precipitateAmount_g ?? 0) > 1e-12 || (mgr?.precipitationSystems.size ?? 0) > 0);
      const hasLiquid = (v.volume_ml ?? 0) > 0.5;
      let gasBucket = v.hasGas ? 1 : 0;
      if (!gasBucket && v.gasFlux?.generated_mol_s) {
        for (const k in v.gasFlux.generated_mol_s) {
          if (v.gasFlux.generated_mol_s[k] > 1e-9) { gasBucket = 1; break; }
        }
      }
      const tempBucket = (v.temperature_c ?? 25) <= 15 ? -1 : (v.temperature_c ?? 25) >= 52 ? 1 : 0;
      const pourActive = pourContactRemaining(v.recentPourContact) > 0 ? 1 : 0;
      const evapActive = (v.evaporationRate_g_s ?? 0) > 1e-8 || (mgr?.evaporationSystem.particles.length ?? 0) > 0 ? 1 : 0;
      const kinProgressBucket = kin ? Math.floor(kin.progress * 10) : -1;
      key += `${id}:${v.isShattered ? 1 : 0}:${hasLiquid ? 1 : 0}:${v.isBoiling ? 1 : 0}:${gasBucket}:${hasPrecip ? 1 : 0}:${v.precipitateSubstance ?? ''}:${(v.foam_ml ?? 0) > 0.05 ? 1 : 0}:${tempBucket}:${pourActive}:${evapActive}:${v.lastReactionId ?? ''}:${kin?.reactionId ?? ''}:${kinProgressBucket};`;
    }
    return key;
  });
  const liveSnapshot = useAppStore.getState();
  const vessels = liveSnapshot.vessels;
  const activeKinetics = liveSnapshot.activeKinetics;
  const stirringVesselId = liveSnapshot.stirringVesselId;
  const activeTool = liveSnapshot.activeTool;
  const selectedVesselId = liveSnapshot.selectedVesselId;
  const addSpill = liveSnapshot.addSpill;
  const startedRuns = useRef(new Map<string, string>());
  const lastOpticalCommitAt = useRef(0);
  const lastChannelSyncAt = useRef(0);
  const liveVesselIds = liveSnapshot.vesselIds.join('\u0000');
  useEffect(() => {
    SimulationEngine.pruneManagers(new Set(Object.keys(useAppStore.getState().vessels)));
  }, [liveVesselIds]);
  void vfxTopologyKey;

  // Flash flare light for intense reactions (Mg burning, explosions)
  const flashLightRef = useRef<THREE.PointLight>(null);
  const flashIntensityRef = useRef(0);
  const flashColorRef = useRef(new THREE.Color('#fffbeb'));
  const flashPositionRef = useRef(new THREE.Vector3());

  // Pre-allocated shockwave pool for zero-allocation table ripples
  const shockwavesPool = useRef<ShockwaveSlot[]>([
    { active: false, x: 0, z: 0, radius: 0, maxRadius: 3.2, opacity: 0 },
    { active: false, x: 0, z: 0, radius: 0, maxRadius: 3.2, opacity: 0 },
    { active: false, x: 0, z: 0, radius: 0, maxRadius: 3.2, opacity: 0 },
    { active: false, x: 0, z: 0, radius: 0, maxRadius: 3.2, opacity: 0 },
  ]);
  const shockwaveMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const shockwaveMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  // Listen to explosion events on the bus
  useEffect(() => {
    const unsubExplosion = vfxBus.on('explosion', (e) => {
      // Mechanical rupture is not evidence for luminous combustion.
      if (e.kind === 'combustion' && Number.isFinite(e.radiantEnergy_J) && e.radiantEnergy_J! > 0) {
        flashIntensityRef.current = Math.min(4, Math.sqrt(e.radiantEnergy_J! / 10));
        flashColorRef.current.set(e.color || '#fee2e2');
        flashPositionRef.current.set(...e.position);
      }

      // Spawn shockwave ring in an available slot
      const slot = shockwavesPool.current.find(s => !s.active) || shockwavesPool.current[0];
      if (slot) {
        slot.active = true;
        slot.x = e.position[0];
        slot.z = e.position[2];
        slot.radius = 0.2;
        slot.maxRadius = 3.2;
        slot.opacity = 0.95;
      }

      // The source requests any liquid glyphs through acid:splatter separately.
      // A flash alone must not synthesize a sulfuric-acid burst.
    });

    const unsubSparks = vfxBus.on('sparks', (e) => {
      flashIntensityRef.current = Math.max(flashIntensityRef.current, 1.8);
      if (e.color) flashColorRef.current.set(e.color);
      flashPositionRef.current.set(...e.position);
    });

    const unsubBurnerReaction = vfxBus.on('burner:reaction', (e) => {
      if (e.flashIntensity > 0.2) {
        flashIntensityRef.current = Math.max(flashIntensityRef.current, Math.min(4.2, e.flashIntensity));
        flashColorRef.current.set(e.primaryColor || '#fffbeb');
        flashPositionRef.current.set(e.position[0], e.position[1] + 1.25, e.position[2]);
      }
      if (e.isDangerous && e.flareBoost >= 2.0) {
        const slot = shockwavesPool.current.find(s => !s.active) || shockwavesPool.current[0];
        if (slot) {
          slot.active = true;
          slot.x = e.position[0];
          slot.z = e.position[2];
          slot.radius = 0.25;
          slot.maxRadius = 2.4;
          slot.opacity = 0.65;
        }
      }
    });

    return () => {
      unsubExplosion();
      unsubSparks();
      unsubBurnerReaction();
    };
  }, [addSpill]);

  useFrame((_, delta) => {
    const live = useAppStore.getState();
    const activeKinetics = live.activeKinetics;
    const vessels = live.vessels;
    const dt = simulationFrameDt(delta, live);
    if (!Number.isFinite(dt) || dt <= 0) return;
    reactionSimulationEngine.retainVessels(new Set(Object.entries(activeKinetics)
      .filter(([, kinetics]) => kinetics.progress < 1).map(([id]) => id)));
    decayVesselVisualChannels(dt);
    const channelNowMs = performance.now();
    if (channelNowMs - lastChannelSyncAt.current >= 66) {
      lastChannelSyncAt.current = channelNowMs;
      const liveDissolving = live.dissolvingSubstances;
      for (const [vid, v] of Object.entries(vessels)) {
        if (vid.startsWith('lesson_vessel_')) continue;
        if (v.isShattered) {
          clearVesselVisualChannels(vid);
          continue;
        }
        if ((v.volume_ml ?? 0) > 0.3 || (v.temperature_c ?? 25) <= 15 || activeKinetics[vid]) {
          const sig = computeSubstanceOpticalSignature(v, activeKinetics[vid], liveDissolving?.[vid]);
          const ch = sig.channels;
          if (
            (ch.schlierenIntensity ?? 0) > 0.01 ||
            (ch.tyndallOpalescence ?? 0) > 0.01 ||
            (ch.reactionFrontWave ?? 0) > 0.01 ||
            (ch.photodarkeningBoost ?? 0) > 0.01 ||
            (ch.wallCondensationFilm ?? 0) > 0.01 ||
            (ch.wallSublimateCoverage ?? 0) > 0.01 ||
            (ch.wallSaltCrustOpacity ?? 0) > 0.01 ||
            (ch.blackbodyGlow ?? 0) > 0.01
          ) {
            updateVesselVisualChannels(vid, ch);
          }
        }
      }
    }
    for (const id of startedRuns.current.keys()) {
      if (!activeKinetics[id] || activeKinetics[id].progress >= 1) startedRuns.current.delete(id);
    }

    // 1. Sync active kinetics with dedicated ReactionSimulationEngine controllers
    for (const [vesselId, kinetics] of Object.entries(activeKinetics)) {
      if (kinetics.progress < 1 && kinetics.reactionId) {
        let runtime = reactionSimulationEngine.getRuntime(vesselId);
        const runKey = `${kinetics.reactionId}:${kinetics.startTime}`;
        if (reactionIsEmitting(kinetics) && startedRuns.current.get(vesselId) !== runKey) {
          startedRuns.current.set(vesselId, runKey);
          runtime = reactionSimulationEngine.startReaction(vesselId, kinetics.reactionId, {
            duration: kinetics.duration || 5.0,
            progress: kinetics.progress || 0.0,
            targetColor: kinetics.targetLiquidColor,
            temperature: vessels[vesselId]?.temperature_c ?? 25,
          });
        }
        if (runtime) {
          runtime.chemistryProgress = kinetics.progress;
          runtime.chemistryRate_s = kinetics.actualProgressRate_s;
          runtime.progress = kinetics.progress;
          runtime.elapsed = kinetics.progress * runtime.duration;
          if (kinetics.rateModel === 'metal_hcl' && vessels[vesselId]) {
            runtime.customData.chemistryProgress = kinetics.progress;
            runtime.customData.chemistryRate = metalAcidProgressRate(kinetics, vessels[vesselId], vesselAgitation(vessels[vesselId],live)>0);
            runtime.customData.gasMolesPerSecond = runtime.customData.chemistryRate * metalAcidMaximumExtent(kinetics);
          }
          if (isSodiumWaterReaction(kinetics.reactionId)) {
            const vessel = vessels[vesselId];
            runtime.customData.chemistryProgress = kinetics.progress;
            runtime.customData.gasMolesPerSecond = sodiumWaterGasMolesPerSecond(kinetics);
            if (kinetics.surfaceReferenceMass_g && kinetics.surfaceReferenceMass_g > 0) {
              runtime.customData.initialMass_g = kinetics.surfaceReferenceMass_g;
            } else if (kinetics.initialVesselBaseline) {
              runtime.customData.initialMass_g = sodiumMetalMass(kinetics.initialVesselBaseline);
            }
          }
        }
      }
    }

    // 2. Step fixed-timestep reaction simulation engine
    reactionSimulationEngine.update(dt, 1.0);

    // 2b. Sync active ReactionProgram timelines with ProgramPlayer
    const ledgerViews: Record<string, LedgerView> = {};
    for (const [vesselId, kinetics] of Object.entries(activeKinetics)) {
      if (reactionIsEmitting(kinetics) && kinetics.program) {
        const runKey = `${kinetics.reactionId}:${kinetics.startTime}`;
        const v = vessels[vesselId];
        const worldProfile = v ? getWorldVesselProfile(v.type, v.capacity_ml) : null;
        const liquidHeightScene = v ? Math.max(0, vesselWorldLiquidSurfaceY(v) - (worldProfile?.baseY ?? 0)) : 0.5;
        programPlayer.ensureProgram(vesselId, kinetics.program, runKey, {
            position: v ? v.position : [0, 0, 0],
            dimensions: worldProfile ? {
              radius: worldProfile.mouthR * METERS_PER_SCENE_UNIT,
              height: worldProfile.H * METERS_PER_SCENE_UNIT,
              liquidY: liquidHeightScene * METERS_PER_SCENE_UNIT,
              mouthY: worldProfile.H * METERS_PER_SCENE_UNIT,
            } : {
              radius: 0.045,
              height: 0.12,
              liquidY: 0.05,
              mouthY: 0.12
            }
          });
        if (v) ledgerViews[vesselId] = buildProgramLedgerView(v, kinetics);
      }
    }
    for (const session of programPlayer.getAllSessions()) {
      if (!reactionIsEmitting(activeKinetics[session.vesselId])) {
        programPlayer.stopProgram(session.vesselId);
      }
    }
    const patches = programPlayer.update(dt, ledgerViews);
    const nowMs = performance.now();
    if (nowMs - lastOpticalCommitAt.current >= 100) {
      const storeVessels = useAppStore.getState().vessels;
      let opticalVessels = storeVessels;
      for (const [vesselId, patch] of Object.entries(patches)) {
        const vessel = storeVessels[vesselId], program = activeKinetics[vesselId]?.program;
        if (!vessel || !program) continue;
        const appearance = programAppearanceChanges(vessel, patch, program);
        if (Object.keys(appearance).length) {
          if (opticalVessels === storeVessels) opticalVessels = { ...storeVessels };
          opticalVessels[vesselId] = { ...vessel, ...appearance };
        }
      }
      if (opticalVessels !== storeVessels) {
        lastOpticalCommitAt.current = nowMs;
        useAppStore.setState({ vessels: opticalVessels });
      }
    }

    // 3. Decay flash flare without React state dispatch
    if (flashLightRef.current) {
      if (flashIntensityRef.current > 0.01) {
        flashIntensityRef.current = Math.max(0, flashIntensityRef.current - dt * 6.0);
        flashLightRef.current.intensity = flashIntensityRef.current * 4.5;
        flashLightRef.current.color.copy(flashColorRef.current);
        flashLightRef.current.position.copy(flashPositionRef.current);
        flashLightRef.current.visible = true;
      } else {
        flashLightRef.current.visible = false;
      }
    }

    // Expand & fade shockwaves directly on meshes (zero state, zero GC)
    for (let i = 0; i < shockwavesPool.current.length; i++) {
      const sw = shockwavesPool.current[i];
      const mesh = shockwaveMeshRefs.current[i];
      const mat = shockwaveMatRefs.current[i];
      if (!mesh || !mat) continue;

      if (sw.active) {
        sw.radius += dt * 4.5;
        sw.opacity -= dt * 1.8;
        if (sw.opacity <= 0.02 || sw.radius >= sw.maxRadius) {
          sw.active = false;
          mesh.visible = false;
        } else {
          mesh.visible = true;
          mesh.position.set(sw.x, LAB_PHYSICS.TABLE_SURFACE_Y + 0.02, sw.z);
          mesh.scale.set(sw.radius, sw.radius, 1);
          mat.opacity = sw.opacity * 0.7;
        }
      } else {
        mesh.visible = false;
      }
    }
  });

  return (
    <group name="vfx_director_layer">
      <GasClouds />
      {/* Global Splash listener for liquid impacts */}
      <Splash />
      <Sparks active={false} listenToEvents />

      {/* Global Ballistic Acid Splatter System with Visible Trajectory Arcs & Workbench Landings */}
      <AcidSplatter />

      {/* Dynamic Flash Light for exothermic flares & explosions */}
      <pointLight
        name="reaction-radiant-flash"
        ref={flashLightRef}
        position={[0, 2.8, 1]}
        intensity={0}
        color="#fffbeb"
        distance={12}
        visible={false}
      />

      {/* Reusable Shockwave Rings on Workbench Table Surface */}
      {[0, 1, 2, 3].map(i => (
        <mesh
          name={`rupture-impulse:${i}`}
          key={i}
          ref={el => { shockwaveMeshRefs.current[i] = el; }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -9999, 0]}
          scale={[0, 0, 0]}
          visible={false}
          raycast={NOOP_RAYCAST}
        >
          <ringGeometry args={[0.88, 1.0, 36]} />
          <meshBasicMaterial
            ref={el => { shockwaveMatRefs.current[i] = el; }}
            color="#fca5a5"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Render active reaction VFX per vessel */}
      {Object.entries(vessels).map(([vesselId, vessel]) => {
        if (vesselId.startsWith('lesson_vessel_')) return null;
        // If vessel is shattered, completely suppress all ongoing and active reaction effects
        if (vessel.isShattered) {
          return null;
        }

        const kinetics = activeKinetics[vesselId];
        const emission = resolveReactionEmission(vessel, kinetics, useAppStore.getState().isSimulationPaused);
        const hasLiquid = (vessel.volume_ml ?? 0) > 0.5;
        // Match the wet-particle/bed handoff to the dry solid fallback.
        // Inactive microdose products still need their physical renderer.
        const hasSolidInventory = vessel.volume_ml > 0.05
          && precipitateComponents(vessel.contents, vessel.precipitateSubstance).length > 0;
        const measuredGas = gasVisualState(vessel);
        const isHotOrActive = (hasLiquid && vessel.isBoiling) || (hasLiquid && vessel.hasGas)
          || hasSolidInventory || (hasLiquid && (vessel.foam_ml ?? 0) > 0.05) || vessel.isExplosion || waterVisualState(vessel).mistRate > 0;
        const rawRecipe: ReactionVfxRecipe | null = kinetics?.reactionId 
          ? getReactionVfxRecipe(kinetics.reactionId)
          : (kinetics ? getGenericVfxRecipe(null, vessel) : (isHotOrActive ? getGenericVfxRecipe(null, vessel) : null));

        const manager = SimulationEngine.findManager(vesselId), plume = manager?.evaporationSystem;
        const hasAirborneTail = !!plume && (plume.particles.length > 0 || plume.pendingSeconds > 1e-12)
          || (manager?.boilingSystem.bubbles.length ?? 0) > 0;
        // Keep one cleanup step when dissolution removes the final product.
        // A stale summary flag cannot leave a dormant particle population.
        const hasSolidTail = (manager?.precipitationSystems.size ?? 0) > 0;
        // Keep the carrier mounted during rod insertion; immersion gates its
        // forcing inside PhysicalSimulationRenderer, not its lifecycle here.
        const hasStirringFlow = hasLiquid && (canStirVessel(vessel)
          && stirringTarget(liveSnapshot) === vessel.id
          || inversionAgitation(vessel) > 0
          || (manager?.vortex.angularSpeed_rad_s ?? 0) !== 0);
        const persistentEqProfile = getEquationVisualProfile(vessel.lastReactionId ?? vessel.studioProgramId);
        const hasPersistentEqEffect = Boolean(
          persistentEqProfile && (
            (hasLiquid && persistentEqProfile.phaseInterface?.mode === 'forming') ||
            (hasLiquid && !vessel.isSealed && persistentEqProfile.meniscusOxidation) ||
            persistentEqProfile.wallSublimate
          )
        );
        const hasTransientOpticalEffect =
          // Dry porous products still occupy the vessel once kinetics end.
          (vessel.contents.some(c => c.phase === 's' && c.mass_g > 0) &&
            /^(carbon_snake_sucrose|nh42cr2o7_volcano)$/.test(vessel.lastReactionId ?? '')) ||
          hasPersistentEqEffect ||
          (hasLiquid && pourContactRemaining(vessel.recentPourContact) > 0) ||
          (hasLiquid && detectDissolutionPlumeState(vessel, useAppStore.getState().dissolvingSubstances?.[vesselId]).active) ||
          (vessel.temperature_c ?? 25) <= 15 ||
          (hasLiquid && (vessel.temperature_c ?? 25) >= 52);
        if (!rawRecipe && !isHotOrActive && !hasAirborneTail && !hasSolidTail && !hasStirringFlow && !hasTransientOpticalEffect && measuredGas.visible.length === 0 && measuredGas.bubbleRate === 0) {
          return null;
        }

        const activeRecipe = rawRecipe || getGenericVfxRecipe(null, vessel);
        const progress = kinetics ? kinetics.progress : 1.0;
        const sampled = sampleRecipeProgress(activeRecipe, progress);
        const simRuntime = reactionSimulationEngine.getRuntime(vesselId);

        const pos = vessel.position;
        const localProfile = getVesselProfile(vessel.type, vessel.capacity_ml);
        const worldProfile = getWorldVesselProfile(vessel.type, vessel.capacity_ml);
        const liquidTopY = pos[1] + vesselWorldLiquidSurfaceY(vessel);
        const mouthY = pos[1] + worldProfile.lipLocal[1];

        const contactRate = kinetics?.contactGas_mol && kinetics.progress < 1 && !vessel.isSealed
          ? gasPacketRate(kinetics.contactGas_mol / kinetics.duration, vessel.temperature_c,
            vessel.environment?.pressure_atm ?? 1) : 0;
        const effectiveBubbleRate = !isSodiumWaterReaction(kinetics?.reactionId) && hasLiquid
          ? Math.max(measuredGas.bubbleRate, contactRate) : 0;

        const effectivePrecipitate = hasLiquid && emission.precipitating && ((simRuntime && (simRuntime.precipitateRate > 0 || simRuntime.turbidity > 0.05))
          || sampled.precipitateActive
          || !!activeRecipe.precipitate);


        return (
          <group key={`${liveSnapshot.pourEpoch}:${vesselId}`} position={pos}>
            {/* Core Realistic Chemical Simulation: Multi-stage Boiling, Stokes Precipitation, Sediment Bed, Clausius-Clapeyron Evaporation */}
            <VesselEffectsFrame vessel={vessel}><PhysicalSimulationRenderer
              vesselId={vesselId}
              baseY={localProfile.baseY}
              mouthY={localProfile.baseY + localProfile.H}
              radius={localProfile.r(vesselLiquidSurfaceY(vessel))}
              mouthRadius={localProfile.mouthR}
              color={sampled.bubblesColor || '#ffffff'}
              reactionGasRate={effectiveBubbleRate}
              reactionPrecipitateActive={effectivePrecipitate}
              reactionPrecipitateSubstance={vessel.precipitateSubstance || sampled.precipitateSubstance || activeRecipe.precipitate?.substance}
            /></VesselEffectsFrame>

            {/* 8-Morphology Precipitate Particle Cascades (PbI2 Golden Rain, AgCl Curd, Fe(OH)3 Floc, Cu(OH)2 Gel, etc.) */}
            {/* Finite-mass suspended solids are rendered once by PhysicalSimulationRenderer. */}

            {/* Gas-Specific Effervescence Bubbles with Worthington Micro-Jets & Minnaert Pops */}
            {/* Thermal and chemical bubbles share the physical renderer. */}

            {/* Water-vapor visuals are emitted once by the physical renderer,
                using the authoritative finite evaporation rate. */}

            {/* Colored exhaust belongs to the room, independently of this
                conditional reaction/source tree. */}

            <SharedVesselTransientEffects vesselId={vesselId} recipe={activeRecipe} />
          </group>
        );
      })}
    </group>
  );
});
