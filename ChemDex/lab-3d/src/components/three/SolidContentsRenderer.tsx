import type { SolidPiece } from '../../types/chemistry';
import { liveSolidPieces } from '../../engine/solidPieces';
import { HydratingPowder, IronChamber } from './MaterialSamples';
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChemical, getSolidMorphology, SolidMorphology } from '../../store/useAppStore';
import { labSound } from '../../utils/audio';
import { solidInventoryFraction } from '../../engine/solidInventory';
import { reactionSimulationEngine } from '../../vfx/reactions/ReactionSimulationEngine';
import { waterPhaseMasses } from '../../engine/waterPhase';
import { liquidGeometry } from '../../science/vesselDimensions';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { ICE_DENSITY_G_ML } from '../../engine/waterProperties';
import { SodiumWaterPellet } from './SodiumWaterPellet';
import { AlkaliWaterPellet } from './AlkaliWaterPellet';
import { attachedMetalMassForRow, DEPOSIT_DENSITY_G_ML, metalSurfaceAppearances, unresolvedMetalMassForSubstrate } from '../../science/metalSurfaceAppearance';
import { ConformalPlatingSheath, MetalDepositLayers } from './MetalDepositLayer';
import { isSuspensionRow } from '../../science/precipitateInventory';
import { stockSolidMaterial } from '../../science/stockAppearance';
import { deliquescenceGlossFactor } from '../../science/phaseTransitions';
import { createStockSolidGeometry, stockSolidChunkCount } from './stockSolidGeometry';
import { createShapedMetalGeometry, getSolidMechanicalProfile } from '../../science/solidMechanicalProfile';
import { buildSlicedSpecimenGeometry } from '../../science/specimenSlicer';
import { createStockSolidLayout, type StockSolidLayout } from './stockSolidLayout';
import { createPowderPileGeometry } from './powderPileGeometry';
import { solidSceneVolume } from '../../science/vesselDimensions';
import { getPrecipitateProfile } from '../../simulation/core/SimulationConfig';
import { simulationFrameDt } from '../../core/clock';
import { sameMolecularFormula } from '../../science/speciesIdentity';
import { getNoiseTexture } from '../../vfx/textures';
import { iceShape, iceBlockDimensions, iceCenterY } from '../../science/iceShape';
import { iceSurfaceFinish, shadeIceInterior } from '../../vfx/materials/iceAppearance';
import { useQualityStore } from '../../vfx/quality';
import { vesselBodyTransform } from '../../science/vesselScale';
import { stockLocalMatrix } from '../../physical/stockCoordinates';
import { presentedStockLocalMatrix } from '../../physical/stockPresentation';
import { moveCarriedVesselIds } from '../../physical/carriedVessels';
import { ContactPowder } from './ContactPowder';
import { renderedVesselBody } from '../../simulation/render/vesselBodyFrames';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { NOOP_RAYCAST } from '../../utils/raycast';

// Shared scratch objects for zero-allocation per-frame transforms
const _dummyMat4 = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyEuler = new THREE.Euler();

interface SolidContentsRendererProps {
  vesselId: string;
  radius?: number;
  baseY?: number;
}

const EMPTY_DISSOLVING: Record<string, number> = {};

export const SolidContentsRenderer = React.memo(function SolidContentsRenderer({
  vesselId,
  radius = 0.75,
  baseY = -0.95,
}: SolidContentsRendererProps) {
  const vessel = useVesselVisualState(state => state.vessels[vesselId]);
  const dissolvingMap = useVesselVisualState(state => state.dissolvingSubstances[vesselId]);
  const dissolving = dissolvingMap || EMPTY_DISSOLVING;
  const stirringVesselId = useVesselVisualState(state => state.stirringVesselId);
  const isStirring = stirringVesselId === vesselId;

  if (!vessel || !vessel.substances || vessel.substances.length === 0) {
    return null;
  }

  const reaction = vessel.lastReactionId ?? vessel.studioProgramId;
  if ((reaction === 'fe_cl2_burn' || vessel.studioProgramId === 'fe_cl2_burn') && vessel.type === 'beaker' && vessel.volume_ml <= 0.01)
    return <IronChamber vessel={vessel}/>;
  const hydrateBed = vessel.contents.some(c => c.formula === 'CuSO4 (solid)' && c.phase === 's')
    && vessel.contents.some(c => c.formula === 'CuSO4·5H2O' && c.phase === 's' && c.mass_g > 0);
  if ((vessel.studioProgramId === 'cuso4_hydration' || hydrateBed)
    && vessel.contents.some(c => c.phase === 's' && c.mass_g > 0)
    && vessel.contents.every(c => c.phase !== 's' || !c.mass_g || ['CuSO4 (solid)', 'CuSO4·5H2O'].includes(c.formula)))
    return <HydratingPowder vessel={vessel}/>;

  // Filter only solid substances present in the vessel
  const solidSubstances = vessel.substances.filter(sub => {
    const entries = vessel.contents.filter(item => item.formula === sub);
    if (entries.length) return entries.some(item => item.phase === 's' && item.location !== 'filter' && item.mass_g > 0
      && (vessel.volume_ml <= 0.05 || !isSuspensionRow(item, vessel.contents, vessel.precipitateSubstance)));
    const chem = getChemical(sub);
    return chem && chem.type === 'solid' && vessel.volume_ml <= 0.05;
  });

  if (solidSubstances.length === 0) {
    return null;
  }

  return (
    <group name={`solids_${vesselId}`}>
      {solidSubstances.map((sub, idx) => {
        if (sub === 'H2O') return <WaterIceMesh key="water-ice" vesselId={vesselId} />;
        const pieces = vessel.solidPieces?.[sub];
        if (sub === 'Na' || sub === 'K' || sub === 'Li' ||
            (sub === 'Ca' && vessel.volume_ml > 0.4 && vessel.contents.some(c => c.phase === 'l' && sameMolecularFormula(c.formula, 'H2O') && c.mass_g > 0.05))) {
          const live = liveSolidPieces(vessel, sub);
          const totalArea = live.reduce((sum, p) => sum + p.initial_g ** (2/3), 0);
          return (live.length ? live : [undefined]).map((piece, index) => {
            const share = piece && totalArea ? piece.initial_g ** (2/3) / totalArea : 1;
            const props = { vesselId, piece, index, share };
            return sub === 'Na'
              ? <SodiumWaterPellet key={piece?.id ?? sub} {...props} />
              : <AlkaliWaterPellet key={piece?.id ?? sub} {...props} species={sub} />;
          });
        }
        const discrete = pieces?.length && pieces.every(p => p.profile) && !vessel.isPulverized;
        const live = discrete ? liveSolidPieces(vessel, sub) : [undefined];
        return live.map((piece, i) => (
          <SolidSubstanceMesh
            key={piece?.id ?? sub}
            piece={piece}
            pieceIndex={i}
            vesselId={vesselId}
            substance={sub}
            vesselRadius={radius}
            baseY={vessel.type === 'filter_funnel' ? baseY : liquidGeometry(vessel.type).floorY}
            dissolveProgress={dissolving[sub] || 0}
            isStirring={isStirring}
          />
        ));
      })}
    </group>
  );
});

function WaterIceMesh({ vesselId }: { vesselId: string }) {
  const vessel = useVesselVisualState(state => state.vessels[vesselId]);
  const reduced = useQualityStore(s => s.effectiveTier === 'low' || s.effectiveTier === 'potato');
  if (!vessel || vessel.isShattered) return null;
  const { ice_g, liquid_g } = waterPhaseMasses(vessel);
  if (ice_g <= 1e-10) return null;
  const chunk = iceBlockDimensions(vessel, ice_g / ICE_DENSITY_G_ML);
  const surface = vesselLiquidSurfaceY(vessel);
  const y = iceCenterY(vessel, ice_g / ICE_DENSITY_G_ML, surface);
  const finish = iceSurfaceFinish(vessel.temperature_c, liquid_g);
  return <mesh name="water-ice" position={[0, y, 0]} scale={[chunk.width, chunk.height, chunk.width]}
    geometry={iceShape().geometry} raycast={NOOP_RAYCAST} castShadow>
    <meshPhysicalMaterial color="#dbeef5" opacity={reduced ? 0.62 : 0.74} transparent
      roughness={finish.roughness} clearcoat={finish.clearcoat} clearcoatRoughness={finish.clearcoatRoughness}
      envMapIntensity={1.6}
      depthWrite={false} onBeforeCompile={shadeIceInterior} customProgramCacheKey={() => 'ice-interior-v1'} />
  </mesh>;
}

interface FloatingAlkaliMetalPelletProps {
  substance?: 'Na' | 'K' | string;
  vesselId: string;
  vesselRadius: number;
  baseY: number;
  dissolveProgress: number;
}

const MAX_SODIUM_TRAIL = 60;

export const FloatingAlkaliMetalPellet = React.memo(function FloatingAlkaliMetalPellet({
  substance = 'Na',
  vesselId,
  vesselRadius,
  baseY,
  dissolveProgress,
}: FloatingAlkaliMetalPelletProps) {
  const visualStore = useVesselVisualStore(), visualRuntime = useVesselVisualRuntime();
  const visualTime = useRef(0);
  const isPotassium = substance === 'K';
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const trailMeshRef = useRef<THREE.InstancedMesh>(null);
  const flameGroupRef = useRef<THREE.Group>(null);
  const steamRef = useRef<THREE.Mesh>(null);
  const meniscusGroupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const lastSoundTime = useRef(0);

  // Motion physics ref (zero GC)
  const motion = useRef({
    x: 0,
    z: 0,
    vx: isPotassium ? 0.48 : 0.35,
    vz: isPotassium ? 0.32 : 0.22,
    spin: 0,
    trail: [] as Array<{ x: number; z: number; age: number; maxAge: number }>,
    lastTrailDrop: 0,
  });

  const vessel = useVesselVisualState(state => state.vessels[vesselId]);
  const kinetics = useVesselVisualState(state => state.activeKinetics[vesselId]);

  const hasLiquid = (vessel?.volume_ml || 0) > 0.5 && !!vessel?.contents.some(c => c.formula === 'H2O' && c.phase === 'l' && c.mass_g > 0);
  const hasIndicator = !!vessel?.contents.some(c => c.formula === 'Phenolphthalein' && c.moles > 1e-12);
  const liquidSurfaceY = vessel ? vesselLiquidSurfaceY(vessel) : baseY;

  const isAlkaliReaction = ['k_h2o', 'potassium_water_reaction', 'K+H2O', 'potassium_water',
    'na_h2o', 'sodium_water', 'alkali_metal_water_na', 'Na+H2O', 'sodium_water_reaction', 'alkali_metal_water'].includes(kinetics?.reactionId ?? '');
  const reactionProgress = isAlkaliReaction ? kinetics.progress : 0;
  const inventoryFraction = solidInventoryFraction(vessel?.contents ?? [], substance);
  const effectiveProgress = inventoryFraction === null ? Math.max(dissolveProgress, reactionProgress) : 1 - inventoryFraction;
  const metalMass = (vessel?.contents ?? []).filter(c => c.formula === substance && c.phase === 's')
    .reduce((sum, c) => sum + Math.max(0, c.mass_g), 0);
  const isConsumed = metalMass <= 1e-10;

  // Molten metal droplet scale (shrinks from ~1.0 down to 0)
  const currentScale = vessel ? Math.cbrt(solidSceneVolume(vessel, metalMass / (isPotassium ? 0.862 : 0.971)) / (4 * Math.PI / 3)) / 0.13 : 0;

  useFrame((state, delta) => {
    if (!groupRef.current || !vessel || isConsumed) return;
    const dt = simulationFrameDt(delta, visualStore.getState());
    const m = motion.current;
    const now = visualRuntime?.elapsed?.() ?? (visualTime.current += dt);

    // Check if ReactionSimulationEngine has dedicated controller running for this vessel
    const simRuntime = visualRuntime?.externallyStepped ? undefined : reactionSimulationEngine.getRuntime(vesselId);
    const cd = simRuntime?.customData;

    const isReacting = hasLiquid && !!isAlkaliReaction && reactionProgress > 0 && reactionProgress < 1;
    const isMolten = isReacting && (cd?.isMolten ?? (effectiveProgress >= (isPotassium ? 0.12 : 0.28)));
    const isIgnited = isReacting && (cd?.isIgnited ?? (effectiveProgress >= (isPotassium ? 0.08 : 0.45) && effectiveProgress <= 0.94));

    const outerFlameColor = isPotassium ? '#c084fc' : '#fbbf24';
    const innerFlameColor = isPotassium ? '#f3e8ff' : '#fffbeb';
    const lightColor = isPotassium ? '#d8b4fe' : '#fbbf24';
    const emissiveColor = isPotassium ? '#c084fc' : '#d97706';

    if (hasLiquid) {
      if (cd && typeof cd.x === 'number' && typeof cd.z === 'number') {
        // Synchronize directly with ReactionSimulationEngine
        m.x = cd.x;
        m.z = cd.z;
        m.vx = cd.vx || 0;
        m.vz = cd.vz || 0;
      } else {
        // Fallback local stochastic jet dynamics
        const kickStrength = isReacting ? (isIgnited ? (isPotassium ? 4.8 : 3.4) : (isPotassium ? 3.0 : 2.4)) : 0.25;
        m.vx += (Math.random() - 0.5) * kickStrength * dt;
        m.vz += (Math.random() - 0.5) * kickStrength * dt;

        // Leidenfrost micro-gas cushion damping (low drag ~80% friction reduction)
        const dampingFactor = isReacting ? 0.94 : 0.86;
        const damping = Math.pow(dampingFactor, dt * 60);
        m.vx *= damping;
        m.vz *= damping;

        m.x += m.vx * dt;
        m.z += m.vz * dt;

        // Elastic wall reflection
        const maxR = vesselRadius * 0.72;
        const curDist = Math.hypot(m.x, m.z);
        if (curDist > maxR) {
          m.x = (m.x / curDist) * maxR;
          m.z = (m.z / curDist) * maxR;
          m.vx = -m.vx * 0.82;
          m.vz = -m.vz * 0.82;
        }
      }

      m.spin += dt * (isMolten ? (isPotassium ? 32.0 : 24.0) : 9.0);

      // Record swirling phenolphthalein trail in water wake
      if (isReacting && hasIndicator && now - m.lastTrailDrop > 0.045 && dt > 0) {
        m.lastTrailDrop = now;
        m.trail.push({ x: m.x, z: m.z, age: 0, maxAge: 2.2 });
      }

      // Age and clean trail
      for (let i = 0; i < m.trail.length; i++) {
        m.trail[i].age += dt;
      }
      while (m.trail.length > 0 && m.trail[0].age > m.trail[0].maxAge) {
        m.trail.shift();
      }

      // Update 60-slot InstancedMesh for swirling phenolphthalein trail (zero-GC, 60fps)
      if (trailMeshRef.current) {
        const count = m.trail.length;
        for (let i = 0; i < MAX_SODIUM_TRAIL; i++) {
          if (i < count) {
            const pt = m.trail[i];
            const frac = pt.age / pt.maxAge;
            const trailR = 0.045 * (1.0 + frac * 1.5);
            _dummyPos.set(pt.x, liquidSurfaceY + 0.002, pt.z);
            _dummyEuler.set(-Math.PI / 2, 0, 0);
            _dummyQuat.setFromEuler(_dummyEuler);
            _dummyScale.set(trailR, trailR, trailR);
            _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
            trailMeshRef.current.setMatrixAt(i, _dummyMat4);
          } else {
            _dummyPos.set(0, -9999, 0);
            _dummyScale.set(0, 0, 0);
            _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
            trailMeshRef.current.setMatrixAt(i, _dummyMat4);
          }
        }
        trailMeshRef.current.instanceMatrix.needsUpdate = true;
        trailMeshRef.current.visible = hasIndicator && count > 0;
      }

      // Slight floating meniscus bobbing
      const bobbing = Math.sin(now * 14.0) * 0.003;
      groupRef.current.position.set(m.x, liquidSurfaceY + 0.03 + bobbing, m.z);
      groupRef.current.rotation.y = m.spin;

      // Update Molten / Solid Pellet Mesh
      if (meshRef.current) {
        if (isMolten) {
          // Centrifugal oblate flattening: flattened vertically, bulging equator
          meshRef.current.scale.set(currentScale * 1.15, currentScale * 0.85, currentScale * 1.15);
        } else {
          // Irregular faceted solid block
          meshRef.current.scale.set(currentScale * 1.12, currentScale * 0.68, currentScale * 0.96);
        }
      }

      // Update Meniscus Depression Ring scale
      if (meniscusGroupRef.current) {
        meniscusGroupRef.current.scale.set(currentScale, currentScale, currentScale);
        meniscusGroupRef.current.visible = hasLiquid && !isConsumed;
      }

      // Update Alkali Metal Flame Cone & Core with turbulent flicker
      if (flameGroupRef.current) {
        flameGroupRef.current.visible = isIgnited;
        if (isIgnited) {
          const flicker = 1.0 + Math.sin(now * 45.0) * 0.16 + (Math.random() - 0.5) * 0.22;
          flameGroupRef.current.scale.set(currentScale * flicker, currentScale * flicker * 1.3, currentScale * flicker);
          flameGroupRef.current.position.y = 0.11 * currentScale + Math.sin(now * 25.0) * 0.004;
        }
      }

      // Update Micro-Steam puff
      if (steamRef.current) {
        const isSteaming = isReacting && (vessel.waterVaporOutflow_g_s ?? 0) > 1e-8;
        steamRef.current.visible = isSteaming;
        if (isSteaming) {
          const puff = 1.0 + Math.sin(now * 16.0) * 0.22;
          steamRef.current.scale.set(currentScale * 0.8 * puff, currentScale * 1.25 * puff, currentScale * 0.8 * puff);
        }
      }

      // Thermal glow during vigorous reaction
      if (lightRef.current) {
        lightRef.current.intensity = isIgnited ? 2.5 : 0;
      }

      // Continuous procedural audio sizzle and micro-pops
      if (isReacting) {
        if (now - lastSoundTime.current > (isPotassium ? 0.32 : 0.42)) {
          labSound.playSodiumSizzlePop(isPotassium ? 0.5 : 0.4, isIgnited ? 0.85 : 0.5);
          lastSoundTime.current = now;
        }
      }
    } else {
      // Dry vessel: exactly 1 metallic pellet resting quietly on the floor
      groupRef.current.position.set(0, baseY + 0.13 * currentScale, 0);
      if (lightRef.current) lightRef.current.intensity = 0;
      if (trailMeshRef.current) trailMeshRef.current.visible = false;
      if (flameGroupRef.current) flameGroupRef.current.visible = false;
      if (steamRef.current) steamRef.current.visible = false;
      if (meniscusGroupRef.current) meniscusGroupRef.current.visible = false;
    }
  });

  if (isConsumed) return null;

  const outerFlameColor = isPotassium ? '#c084fc' : '#fbbf24';
  const innerFlameColor = isPotassium ? '#f3e8ff' : '#fffbeb';
  const lightColor = isPotassium ? '#d8b4fe' : '#fbbf24';
  const emissiveColor = isPotassium ? '#c084fc' : '#d97706';

  return (
    <>
      {/* 0. Swirling Alkaline Phenolphthalein Trail across water surface (InstancedMesh) */}
      <instancedMesh
        ref={trailMeshRef}
        args={[undefined, undefined, MAX_SODIUM_TRAIL]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={4}
        visible={false}
      >
        <circleGeometry args={[1.0, 16]} />
        <meshBasicMaterial
          color="#f43f5e"
          transparent
          opacity={0.65}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      <group ref={groupRef} position={[0, hasLiquid ? liquidSurfaceY + 0.03 : baseY + 0.065, 0]}>
        {/* 1. Low-profile cut block melting into a shimmering mercury-like liquid droplet */}
        <mesh
          ref={meshRef}
          scale={[currentScale, currentScale, currentScale]}
        >
          {effectiveProgress >= (isPotassium ? 0.12 : 0.28) ? (
            <sphereGeometry args={[0.13, 24, 24]} />
          ) : (
            <dodecahedronGeometry args={[0.13, 0]} />
          )}
          <meshStandardMaterial
            color="#bfc2c5"
            emissive="#000000"
            emissiveIntensity={0}
            roughness={effectiveProgress >= 0.2 ? 0.02 : 0.28}
            metalness={1.0}
          />
        </mesh>

        {/* 2. Surface Meniscus Depression Ring & Capillary Ripple Ring */}
        <group ref={meniscusGroupRef} position={[0, -0.02, 0]}>
          {/* Dark meniscus indentation */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.06, 0.16, 32]} />
            <meshBasicMaterial color="#0284c7" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* Outer reflective capillary ripple */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
            <ringGeometry args={[0.16, 0.30, 32]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>

        {/* 3. Localized Characteristic Flame Cone (Lilac for K, Yellow for Na) & Inner Core */}
        <group ref={flameGroupRef} position={[0, 0.11 * currentScale, 0]} visible={false}>
          {/* Outer Characteristic Flame Cone */}
          <mesh scale={[0.9, 1.35, 0.9]}>
            <coneGeometry args={[0.09, 0.28, 16]} />
            <meshBasicMaterial color={outerFlameColor} transparent opacity={0.85} depthWrite={false} />
          </mesh>
          {/* Inner White-Hot Core */}
          <mesh scale={[0.45, 0.9, 0.45]}>
            <coneGeometry args={[0.05, 0.18, 12]} />
            <meshBasicMaterial color={innerFlameColor} transparent opacity={0.95} depthWrite={false} />
          </mesh>
        </group>

        {/* 4. Exothermic Glow PointLight */}
        <pointLight
          ref={lightRef}
          color={lightColor}
          intensity={0}
          distance={2.4}
        />

        {/* 5. Trailing Micro-Steam puff when reacting */}
        <mesh ref={steamRef} position={[0, 0.08, 0]} visible={false}>
          <coneGeometry args={[0.06, 0.16, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.32} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
});

// Backward compatible alias
export const FloatingSodiumPellet = FloatingAlkaliMetalPellet;

interface SolidSubstanceMeshProps {
  piece?: SolidPiece;
  pieceIndex?: number;
  vesselId: string;
  substance: string;
  vesselRadius: number;
  baseY: number;
  dissolveProgress: number;
  isStirring: boolean;
}

export const SolidSubstanceMesh = React.memo(function SolidSubstanceMesh({
  vesselId, substance, vesselRadius, baseY, isStirring, piece: specimen, pieceIndex = 0,
}: SolidSubstanceMeshProps) {
  const visualStore = useVesselVisualStore(), visualRuntime = useVesselVisualRuntime();
  const vessel = useVesselVisualState(state => state.vessels[vesselId]);
  const reduced = useQualityStore(s => s.effectiveTier === 'low' || s.effectiveTier === 'potato');
  // The phase ledger uses CuSO4 in both phases. Its unqualified stock is
  // aqueous and has no powder density, so use the explicit dry material.
  const stockChemical = getChemical(substance === 'CuSO4' ? 'CuSO4 (solid)' : substance);
  const chemical = stockChemical?.type === 'solid' ? stockChemical : getChemical(`${substance} (s)`);
  const rows = vessel?.contents.filter(c => c.formula === substance && c.phase === 's'
    && c.location !== 'filter' && c.location !== 'foam'
    && !(attachedMetalMassForRow(vessel, c) > 0)
    && (vessel.volume_ml <= 0.05 || !isSuspensionRow(c, vessel.contents, vessel.precipitateSubstance))) ?? [];
  const mass = specimen?.mass_g ?? rows.reduce((sum, row) => sum + Math.max(0, row.mass_g), 0);
  const product = rows.some(c => c.solidOrigin === 'precipitate') ? getPrecipitateProfile(substance) : null;
  const dryManganate = substance === 'K2MnO4' && vessel?.volume_ml === 0;
  const density = dryManganate ? 2.78 : product && product.modelBasis !== 'generic_fallback'
    ? product.particleDensity_g_cm3 : chemical?.type === 'solid' ? chemical.density : undefined;
  const pulverized = vessel?.isPulverized;
  const morphology: SolidMorphology = pulverized || product ? 'POWDER' : getSolidMorphology(stockChemical?.formula ?? substance);
  const material = stockSolidMaterial(chemical, morphology, substance);
  if (dryManganate) material.color = '#23583b';
  else if (product) { material.color = product.color; material.roughness = product.roughness; material.metalness = product.metalness ?? 0; }
  const deliquescence = vessel ? deliquescenceGlossFactor(substance, vessel) : 0;
  if (deliquescence > 0) {
    material.roughness = material.roughness * (1 - 0.78 * deliquescence);
  }
  const attachments = vessel ? metalSurfaceAppearances(vessel).filter(coating => sameMolecularFormula(coating.substrate, substance)) : [];
  const staticAttachments = attachments.map(coating => {
    const assigned = unresolvedMetalMassForSubstrate(vessel!, substance, coating.product) * mass / coating.substrateMass_g;
    return { ...coating, attachedMass_g: assigned, colorFraction: assigned > 0 ? assigned / (assigned + mass) : 0 };
  });
  const preparedProfile = specimen?.profile ?? vessel?.preparedSolidProfiles?.[substance];
  const powder = morphology === 'POWDER' && !(preparedProfile && !pulverized && !product && (preparedProfile.polygon || preparedProfile.shape!=='block'));
  const grainTexture = useMemo(() => getNoiseTexture(128, 128), []);
  const color = new THREE.Color(material.color);
  const sugar = substance.startsWith('C12H22O11') && vessel?.lastReactionId==='carbon_snake_sucrose';
  if (sugar) {
    const char = vessel.contents.reduce((sum,c)=>sum+(c.formula==='C' && c.phase==='s' ? c.mass_g : 0),0);
    const converted = char / Math.max(1e-9,char+mass*.421);
    color.lerp(new THREE.Color('#c4842a'),Math.min(1,converted*18));
    color.lerp(new THREE.Color('#201714'),Math.min(1,Math.max(0,(converted-.055)*4)));
  }
  if (powder) for (const attachment of staticAttachments) color.lerp(new THREE.Color(attachment.color), attachment.colorFraction);
  const customShape = vessel?.customSolidShapes?.[substance];
  const hasSlicedPolygon = !powder && Boolean(preparedProfile?.polygon && preparedProfile.cutEdges && preparedProfile.polygon.length >= 3);
  const geometry = useMemo(() => {
    if (hasSlicedPolygon && preparedProfile?.polygon && preparedProfile.cutEdges) {
      return buildSlicedSpecimenGeometry(
        preparedProfile.polygon,
        preparedProfile.cutEdges,
        preparedProfile.thicknessRatio ?? 0.68,
        true,
      );
    }
    const shape = preparedProfile?.shape ?? customShape?.shape;
    const bendAmount = preparedProfile?.bendAmount ?? customShape?.bendAmount ?? 0;
    const cutCount = preparedProfile?.cutCount ?? 0;
    const lengthScale = preparedProfile?.lengthScale ?? 1.0;
    if (!powder && shape && ((shape !== 'block' && shape !== 'straight') || ((preparedProfile || cutCount > 0) && shape === 'straight'))) {
      return createShapedMetalGeometry(morphology, shape, bendAmount, lengthScale, preparedProfile?.bendPoints);
    }
    return createStockSolidGeometry(morphology, substance);
  }, [
    powder,
    hasSlicedPolygon,
    preparedProfile?.polygon,
    preparedProfile?.cutEdges,
    preparedProfile?.thicknessRatio,
    preparedProfile?.shape,
    preparedProfile?.bendAmount,
    preparedProfile?.cutCount,
    preparedProfile?.lengthScale,
    preparedProfile?.bendPoints,
    customShape?.shape,
    customShape?.bendAmount,
    morphology,
    substance,
  ]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const slicedDualMaterials = useMemo(() => {
    if (!hasSlicedPolygon) return null;
    const mechProfile = getSolidMechanicalProfile(substance);
    const isCrystal = mechProfile.canCleave;
    const outer = new THREE.MeshPhysicalMaterial({
      color: isCrystal ? color : new THREE.Color(mechProfile.oxidizedColor),
      roughness: isCrystal ? Math.max(0.22, material.roughness) : 0.56,
      metalness: isCrystal ? material.metalness : 0.54,
      flatShading: isCrystal,
    });
    const fresh = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(mechProfile.freshCutColor),
      emissive: isCrystal ? new THREE.Color('#000000') : new THREE.Color('#f1f5f9'),
      emissiveIntensity: isCrystal ? 0 : 0.24,
      roughness: isCrystal ? 0.16 : 0.14,
      metalness: isCrystal ? Math.max(0.2, material.metalness) : 0.80,
      envMapIntensity: isCrystal ? 1.45 : 2.1,
      flatShading: isCrystal,
    });
    return [outer, fresh];
  }, [hasSlicedPolygon, substance, color.getHex(), material.roughness, material.metalness]);
  useEffect(() => () => { slicedDualMaterials?.forEach(m => m.dispose()); }, [slicedDualMaterials]);
  const isSinglePreparedSpecimen = !powder && Boolean(
    preparedProfile || (customShape && customShape.shape !== 'block' && customShape.shape !== 'straight'),
  );
  const layoutMorphology: SolidMorphology = isSinglePreparedSpecimen ? 'NAIL' : morphology;
  const sceneVolume = vessel && density && density > 0 ? solidSceneVolume(vessel, mass / density) : 0;
  const initialMass = specimen?.initial_g ?? rows.reduce((sum, row) => sum + Math.max(row.mass_g, row.initialMass_g
    ?? (row.initialMoles !== undefined && chemical ? row.initialMoles * chemical.molarMass : row.mass_g)), 0);
  const initialSceneVolume = vessel && density && density > 0 ? solidSceneVolume(vessel, initialMass / density) : 0;
  const referenceLayout = useMemo(() => !powder && vessel ? createStockSolidLayout(vessel.type, layoutMorphology, geometry,
    sceneVolume, initialSceneVolume, baseY, !vessel.isSealed) : null,
    [powder, vessel?.type, vessel?.isSealed, layoutMorphology, geometry, sceneVolume, initialSceneVolume, baseY]);
  // A growing hydrate can have only a trace of its former crystals left in
  // the asynchronous grain snapshot. Until the new crystals arrive, render
  // the current inventory with the same packed layout used for initial fill.
  // Never expand the tiny surviving poses into overlapping giant crystals.
  const motion = useMemo(() => {
    const snapshot = vessel?.stockMotion;
    if (!snapshot || morphology !== 'HYDRATE_CRYSTAL') return snapshot;
    let represented = 0;
    for (const grain of snapshot.grains) {
      if (grain.formula === substance && grain.mass_g > 0) represented += grain.mass_g;
    }
    return represented + 1e-8 < mass ? undefined : snapshot;
  }, [vessel?.stockMotion, morphology, substance, mass]);
  const layout = useMemo(() => {
    const poses = motion?.grains.filter(p => p.formula === substance && p.mass_g > 0 && (!specimen || p.id === specimen.id));
    if (powder || !vessel || !poses?.length) {
      if (!specimen || !referenceLayout || !pieceIndex) return referenceLayout;
      return { ...referenceLayout, pieces: referenceLayout.pieces.map(p => ({
        ...p, matrix: p.matrix.clone().setPosition(p.x + .12 * Math.sin(pieceIndex * 2.4),
          p.matrix.elements[13], p.z + .12 * Math.cos(pieceIndex * 2.4)),
      })) };
    }
    const represented = poses.reduce((s, p) => s + p.mass_g, 0), factor = Math.cbrt(Math.min(1, mass / represented));
    return { status: 'contact-simulated' as const, unitVolume: 1, materialVolume: sceneVolume, pieces: poses.map(p => {
      const matrix = stockLocalMatrix(vessel, { ...p, scale_m: p.scale_m * factor });
      const center = new THREE.Vector3().setFromMatrixPosition(matrix), scale = new THREE.Vector3().setFromMatrixScale(matrix).x;
      const radius = geometry.boundingSphere!.radius * scale;
      return { matrix, x: center.x, z: center.z, bottom: center.y - radius, top: center.y + radius, radius };
    }) };
  }, [motion, vessel?.position, vessel?.rotationY, vessel?.rotationZ, vessel?.physicalMotion, referenceLayout, powder, mass, substance, geometry, sceneVolume, specimen?.id, pieceIndex]);
  const count = Math.max(1, layout?.pieces.length ?? stockSolidChunkCount(layoutMorphology));
  // A vessel may contain both filings and a nail of the same metal. Partition
  // the shared deposit by surviving substrate mass instead of drawing it twice.
  const attachedSceneVolume = vessel ? solidSceneVolume(vessel, staticAttachments.reduce((sum, attachment) => sum
    + attachment.attachedMass_g / DEPOSIT_DENSITY_G_ML[attachment.product], 0)) : 0;
  const contactPowder = powder && vessel?.stockMotion?.grains.some(p => p.formula === substance && p.mass_g > 0) && !!density;
  const powderGeometry = useMemo(() => powder && !contactPowder && sceneVolume > 0 && vessel
    ? createPowderPileGeometry(vessel.type, (sceneVolume + attachedSceneVolume) / 0.55, vesselRadius * 0.85) : null,
    [powder, contactPowder, sceneVolume, attachedSceneVolume, vessel?.type, vesselRadius]);
  useEffect(() => () => powderGeometry?.dispose(), [powderGeometry]);
  const chunksRef = useRef<THREE.InstancedMesh>(null);
  const clamp = useRef<THREE.Group>(null);
  const head = useMemo(() => {
    if (substance !== 'Fe (nail)') return null;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    return geometry.boundingBox!.max;
  }, [substance, geometry]);
  const uploaded = useRef<{ mesh: THREE.InstancedMesh; layout: StockSolidLayout } | null>(null);
  const coatingFrame = () => {
    const app = visualStore.getState();
    const liveVessel = app.vessels[vesselId] ?? vessel;
    if (!liveVessel || powder || !layout) return null;
    const liveMotion = liveVessel.stockMotion ?? motion;
    const poses = liveMotion?.grains.filter(p => p.formula === substance && p.mass_g > 0 && (!specimen || p.id === specimen.id));
    const liveRows = liveVessel.contents.filter(c => c.formula === substance && c.phase === 's'
      && c.location !== 'filter' && c.location !== 'foam'
      && !(attachedMetalMassForRow(liveVessel, c) > 0)
      && (liveVessel.volume_ml <= 0.05 || !isSuspensionRow(c, liveVessel.contents, liveVessel.precipitateSubstance)));
    const liveMass = specimen?.mass_g ?? (liveRows.reduce((sum, row) => sum + Math.max(0, row.mass_g), 0) || mass);
    const factor = poses?.length ? Math.cbrt(Math.min(1, liveMass / poses.reduce((sum, p) => sum + p.mass_g, 0))) : 1;
    const body = visualRuntime?.externallyStepped ? undefined : renderedVesselBody(vesselId)?.matrixWorld;
    const carried = moveCarriedVesselIds(app).has(vesselId);
    const liveAttachments = metalSurfaceAppearances(liveVessel).filter(coating => sameMolecularFormula(coating.substrate, substance));
    const subTotal = liveAttachments[0]?.substrateMass_g || liveMass;
    return { vessel: liveVessel, geometry, carriers: layout.pieces.map((piece, i) => ({ id: poses?.[i]?.id,
      share: liveMass / subTotal / layout.pieces.length, matrix: poses?.[i] ? visualRuntime?.externallyStepped
        ? stockLocalMatrix(liveVessel, { ...poses[i], scale_m: poses[i].scale_m * factor }, body)
        : presentedStockLocalMatrix(liveVessel, { ...poses[i], scale_m: poses[i].scale_m * factor }, body, carried) : piece.matrix })) };
  };

  useFrame(() => {
    if (!chunksRef.current || powder || !layout) return;
    const previous = uploaded.current;
    if (!motion && previous?.mesh === chunksRef.current && previous.layout === layout) return;
    chunksRef.current.visible = sceneVolume > 0;
    chunksRef.current.userData.stockSolid = { status: layout.status, materialSceneVolume: sceneVolume, initialSceneVolume,
      pieces: layout.pieces.length, poseBasis: motion ? 'rapier-stock-contact' : 'body-fixed-envelope-reference' };
    const poses = motion?.grains.filter(p => p.formula === substance && p.mass_g > 0 && (!specimen || p.id === specimen.id));
    const motionScale = poses?.length ? Math.cbrt(Math.min(1, mass / poses.reduce((s, p) => s + p.mass_g, 0))) : 1;
    const bodyMatrix = visualRuntime?.externallyStepped ? undefined : renderedVesselBody(vesselId)?.matrixWorld;
    const app = visualStore.getState(), carried = moveCarriedVesselIds(app).has(vesselId);
    for (let i = 0; i < layout.pieces.length; i++) {
      _dummyMat4.copy(layout.pieces[i].matrix);
      if (motion && vessel) {
        const p = poses?.[i];
        if (p) _dummyMat4.copy(visualRuntime?.externallyStepped
          ? stockLocalMatrix(vessel, { ...p, scale_m: p.scale_m * motionScale }, bodyMatrix)
          : presentedStockLocalMatrix(vessel, { ...p, scale_m: p.scale_m * motionScale }, bodyMatrix, carried));
      }
      _dummyMat4.decompose(_dummyPos, _dummyQuat, _dummyScale);
      if (clamp.current && head && i === 0) {
        clamp.current.position.copy(_dummyPos);
        clamp.current.position.y += head.y * _dummyScale.y;
        clamp.current.scale.set(head.x * _dummyScale.x, 1, head.x * _dummyScale.x);
      }
      chunksRef.current.setMatrixAt(i, _dummyMat4);

    }
    chunksRef.current.instanceMatrix.needsUpdate = true;
    uploaded.current = { mesh: chunksRef.current, layout };
  });

  if (!(sceneVolume > 0)) return null;
  return <group name={`stock-solid-${substance}`}>
    {contactPowder && vessel && density
      ? <ContactPowder vessel={vessel} formula={substance} mass_g={mass} density={density} color={sugar ? '#'+color.getHexString() : material.color} />
      : powder && powderGeometry ? <mesh geometry={powderGeometry} raycast={NOOP_RAYCAST} renderOrder={3}>
      <meshStandardMaterial color={color} roughness={material.roughness} metalness={material.metalness}
        bumpMap={grainTexture} bumpScale={0.003} />
    </mesh> : hasSlicedPolygon && slicedDualMaterials ? <instancedMesh ref={chunksRef} frustumCulled={false} name={`stock_solid_${vesselId}_${substance}`} args={[geometry, slicedDualMaterials, count]} raycast={NOOP_RAYCAST} renderOrder={3} />
    : <instancedMesh ref={chunksRef} frustumCulled={false} name={`stock_solid_${vesselId}_${substance}`} args={[geometry, undefined, count]} raycast={NOOP_RAYCAST} renderOrder={3}>
      <meshPhysicalMaterial color={color} roughness={material.roughness} metalness={material.metalness}
        specularIntensity={material.specularIntensity} anisotropy={reduced ? 0 : material.anisotropy}
        clearcoat={deliquescence * 0.92} clearcoatRoughness={0.06}
        flatShading={material.flatShading} />
    </instancedMesh>}
    {head && vessel?.nailTravel !== undefined && <group ref={clamp}>
      {[-1,1].map(side=><group key={side} position-x={side}>
        <mesh position-y={.56} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[.16,1.19,.48]}/>
          <meshStandardMaterial color="#94a3b8" metalness={.78} roughness={.35}/>
        </mesh>
        <mesh position-y={.94} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[.29,.5,.68]}/>
          <meshStandardMaterial color="#1b6b73" roughness={.68}/>
        </mesh>
      </group>)}
      <mesh position-y={1.18} raycast={NOOP_RAYCAST}>
        <boxGeometry args={[2.28,.035,.67]}/>
        <meshStandardMaterial color="#1b6b73"/>
      </mesh>
    </group>}
    {!powder && attachments.length > 0 && <ConformalPlatingSheath substrate={substance} readFrame={coatingFrame} capacity={count} />}
    {!powder && attachments.length > 0 && <MetalDepositLayers substrate={substance} readFrame={coatingFrame} capacity={count} />}
  </group>;
});
