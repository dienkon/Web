import type { SolidPiece } from '../../types/chemistry';
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simulationFrameDt } from '../../core/clock';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { reactionSimulationEngine } from '../../vfx/reactions/ReactionSimulationEngine';
import { sodiumSurfaceRadius, vesselLiquidSurfaceY, liquidGeometry } from '../../science/vesselGeometry';
import { solidSceneVolume } from '../../science/vesselDimensions';
import { createSodiumMotion, stepSodiumMotion } from '../../science/sodiumMotion';
import { createHydrogenAirMixTracker, stepSodiumHydrogenAirIgnition } from '../../science/sodiumHydrogenIgnition';
import { applySodiumPelletShape, sodiumPelletShape } from '../../vfx/geometry/sodiumPellet';
import { buildSlicedSpecimenGeometry } from '../../science/specimenSlicer';
import { getSolidMechanicalProfile } from '../../science/solidMechanicalProfile';
import { createProceduralFlameMaterial } from '../../vfx/materials/flameShader';
import { sameMolecularFormula } from '../../science/speciesIdentity';
import { labSound } from '../../utils/audio';
import { vfxBus } from '../../vfx/bus';

export type ReactiveMetalSpecies = 'Li' | 'K' | 'Ca';

interface MetalWaterSpec {
  density_g_cm3: number;
  meltingPoint_c: number;
  sinks: boolean;
  autoIgnites: boolean;
  recoilSpeed: number;
  metalColor: string;
  roughnessSolid: number;
  flamePalette?: {
    baseColor: [number, number, number];
    coreColor: [number, number, number];
    tipColor: [number, number, number];
    alphaScale: number;
  };
  lightColor: string;
  trailColor: string;
}

export const METAL_WATER_SPECS: Record<ReactiveMetalSpecies, MetalWaterSpec> = {
  Li: {
    density_g_cm3: 0.534,
    meltingPoint_c: 180.5, // Remains unmelted faceted solid block on 25-100 °C water!
    sinks: false,
    autoIgnites: false,
    recoilSpeed: 0.42,
    metalColor: '#cbd5e1',
    roughnessSolid: 0.42,
    lightColor: '#f43f5e',
    trailColor: '#ec4899',
  },
  K: {
    density_g_cm3: 0.862,
    meltingPoint_c: 63.5, // Melts almost immediately into a silvery globule & autoignites with lilac flame!
    sinks: false,
    autoIgnites: true,
    recoilSpeed: 2.05,
    metalColor: '#d1d5db',
    roughnessSolid: 0.26,
    flamePalette: {
      baseColor: [0.48, 0.22, 0.88], // Violet-lilac K atomic emission (766.5 nm + 404.4 nm)
      coreColor: [0.92, 0.80, 1.00], // Brilliant pale lilac-white core
      tipColor: [0.75, 0.42, 0.98],  // Lilac tip
      alphaScale: 0.58,
    },
    lightColor: '#d8b4fe',
    trailColor: '#ec4899',
  },
  Ca: {
    density_g_cm3: 1.55, // Sinks to vessel floor! Evolves steady H2 bubble plume & milky Ca(OH)2 cloud
    meltingPoint_c: 842.0,
    sinks: true,
    autoIgnites: false,
    recoilSpeed: 0.08,
    metalColor: '#94a3b8',
    roughnessSolid: 0.52,
    lightColor: '#fb923c',
    trailColor: '#f8fafc',
  },
};

const TRAIL_COUNT = 54;
const BUBBLE_COUNT = 32;
const SPARK_COUNT = 28;

export function reactiveMetalMass_g(contents: Array<{ formula: string; phase?: string; mass_g: number }>, species: ReactiveMetalSpecies): number {
  let sum = 0;
  for (const item of contents) {
    if (item.phase === 's' && item.mass_g > 0 && sameMolecularFormula(item.formula, species)) {
      sum += item.mass_g;
    }
  }
  return sum;
}

/**
 * Unified, deterministic, pause-safe 3D physical dynamics for Li, K, and Ca in water:
 * - Li (0.534 g/cm³): floats high, unmelted faceted block (mp 180.5 °C), steady H2 fizz, no self-ignition.
 * - K  (0.862 g/cm³): melts rapidly (mp 63.5 °C), vigorous Leidenfrost darting, lilac/violet flame & light.
 * - Ca (1.550 g/cm³): sinks to vessel floor, vigorous rising H2 bubble plume & milky Ca(OH)2 wake.
 */
export const AlkaliWaterPellet = React.memo(function AlkaliWaterPellet({
  vesselId,
  species, piece, index = 0, share = 1,
}: {
  piece?: SolidPiece; index?: number; share?: number;
  vesselId: string;
  species: ReactiveMetalSpecies;
}) {
  const spec = METAL_WATER_SPECS[species];
  const visualStore = useVesselVisualStore();
  const visualRuntime = useVesselVisualRuntime();
  const vessel = useVesselVisualState(state => state.vessels[vesselId]);

  const pelletRef = useRef<THREE.Mesh>(null);
  const slicedRef = useRef<THREE.Mesh>(null);
  const meniscusRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const bubblesRef = useRef<THREE.InstancedMesh>(null);
  const sparksRef = useRef<THREE.InstancedMesh>(null);
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const preparedSpecies = piece ? piece.profile : vessel?.preparedSolidProfiles?.[species];
  const slicedGeo = useMemo(() => {
    if (!preparedSpecies?.polygon || !preparedSpecies.cutEdges || preparedSpecies.polygon.length < 3) return null;
    return buildSlicedSpecimenGeometry(preparedSpecies.polygon, preparedSpecies.cutEdges, preparedSpecies.thicknessRatio ?? 0.72, true);
  }, [preparedSpecies?.polygon, preparedSpecies?.cutEdges, preparedSpecies?.thicknessRatio]);
  const slicedMats = useMemo(() => {
    if (!slicedGeo) return null;
    const prof = getSolidMechanicalProfile(species);
    return [
      new THREE.MeshStandardMaterial({ color: prof.oxidizedColor, roughness: 0.54, metalness: 0.56 }),
      new THREE.MeshStandardMaterial({ color: prof.freshCutColor, roughness: 0.08, metalness: 0.96, envMapIntensity: 2.1 }),
    ];
  }, [slicedGeo, species]);
  useEffect(() => () => {
    slicedGeo?.dispose();
    slicedMats?.forEach(m => m.dispose());
  }, [slicedGeo, slicedMats]);

  const motion = useMemo(() => ({
    x: 0,
    z: 0,
    time: 0,
    lastDrop: 0,
    lastSound: 0,
    lastCrackle: 0,
    lastRipple: 0,
    lastMelt: -1,
    recoil: createSodiumMotion(`${piece?.id ?? vesselId}:${species}`),
    airMix: createHydrogenAirMixTracker(`${piece?.id ?? vesselId}:${species}:h2o2`),
    sampleRevision: -1,
    gasCredit: 0,
    nextBubble: 0,
    nextSpark: 0,
    gas: Array.from({ length: BUBBLE_COUNT }, () => ({ x: 0, z: 0, y: 0, size: 0, age: 0, life: 0 })),
    sparks: Array.from({ length: SPARK_COUNT }, () => ({
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, age: 0, life: 0,
    })),
    points: [] as Array<{ x: number; z: number; age: number }>,
  }), [vesselId, piece?.id, species]);

  const scratch = useMemo(() => new THREE.Object3D(), []);
  const geometry = useMemo(() => new THREE.BufferGeometry(), []);
  const flameMaterial = useMemo(
    () => (spec.flamePalette ? createProceduralFlameMaterial(spec.flamePalette) : null),
    [spec.flamePalette]
  );

  useEffect(() => {
    applySodiumPelletShape(geometry, sodiumPelletShape(0));
    return () => {
      geometry.dispose();
      flameMaterial?.dispose();
    };
  }, [geometry, flameMaterial]);

  useFrame((_, delta) => {
    const state = visualStore.getState();
    const v = state.vessels[vesselId];
    if (!v || !pelletRef.current) return;

    if (v.isShattered) {
      pelletRef.current.visible = false;
      if (meniscusRef.current) meniscusRef.current.visible = false;
      if (flameRef.current) flameRef.current.visible = false;
      if (bubblesRef.current) bubblesRef.current.visible = false;
      if (sparksRef.current) sparksRef.current.visible = false;
      if (trailRef.current) trailRef.current.visible = false;
      if (lightRef.current) lightRef.current.intensity = 0;
      return;
    }

    const mass = piece?.mass_g ?? reactiveMetalMass_g(v.contents, species);
    const hasWater = v.volume_ml > 0.4 && v.contents.some(c => c.phase === 'l' && sameMolecularFormula(c.formula, 'H2O') && c.mass_g > 0.05);
    const hasIndicator = v.contents.some(c => c.formula === 'Phenolphthalein' && c.moles > 1e-12);
    const kinetics = state.activeKinetics[vesselId];
    const progress = kinetics ? kinetics.progress : 0;
    const isReacting = hasWater && mass > 1e-10 && (!kinetics || progress < 1);

    const dt = simulationFrameDt(delta, state);
    const m = motion;

    if (m.sampleRevision !== (v.effectSampleRevision ?? 0)) {
      m.sampleRevision = v.effectSampleRevision ?? 0;
      m.recoil = createSodiumMotion(`${piece?.id ?? vesselId}:${species}:${m.sampleRevision}`);
      m.airMix = createHydrogenAirMixTracker(`${piece?.id ?? vesselId}:${species}:h2o2:${m.sampleRevision}`);
      m.x = 0;
      m.z = 0;
      m.points = [];
      m.gasCredit = 0;
      for (const b of m.gas) b.life = 0;
      for (const s of m.sparks) s.life = 0;
    }

    m.time += dt;

    const sceneVol = solidSceneVolume(v, Math.max(0, mass) / spec.density_g_cm3);
    const radius = Math.max(0.008, Math.cbrt((3 * sceneVol) / (4 * Math.PI)));
    const floorY = liquidGeometry(v.type).floorY;
    const surfaceY = vesselLiquidSurfaceY(v);

    // Melt factor: K melts quickly above 63.5 °C or 10% reaction progress; Li & Ca never melt in liquid water!
    const melt =
      species === 'K' && isReacting
        ? Math.min(1, Math.max((v.temperature_c - 32) / 32, Math.min(1, m.time / 0.45)))
        : 0;
    if (Math.abs(melt - m.lastMelt) > 1e-3) {
      applySodiumPelletShape(geometry, sodiumPelletShape(melt));
      m.lastMelt = melt;
    }

    const maxR = Math.max(0, sodiumSurfaceRadius(v) - radius * 1.15);
    const simRuntime = visualRuntime?.externallyStepped ? undefined : reactionSimulationEngine.getRuntime(vesselId);
    const controllerPos = simRuntime?.customData?.pelletPosition as [number, number, number] | undefined;

    if (hasWater && isReacting && dt > 0) {
      if (!visualRuntime?.externallyStepped && m.time - m.lastRipple >= (species === 'K' ? 0.12 : 0.18)) {
        m.lastRipple = m.time;
        vfxBus.emit('surface:ripple', {
          vesselId,
          localPoint: [m.x, surfaceY, m.z],
          intensity: species === 'K' ? 0.56 : species === 'Li' ? 0.34 : 0.28,
        });
      }
      if (!piece && species === 'K' && controllerPos) {
        m.x = controllerPos[0];
        m.z = controllerPos[2];
      } else {
        stepSodiumMotion(m.recoil, dt, maxR, spec.recoilSpeed * (1 + melt * 0.4));
        m.x = m.recoil.x;
        m.z = m.recoil.z;
      }
    } else if (!hasWater) {
      const offset = Math.min(maxR, Math.sqrt(index) * radius * 2.6);
      m.x = offset * Math.cos(index * 2.4);
      m.z = offset * Math.sin(index * 2.4);
    }

    const dist = Math.hypot(m.x, m.z);
    if (dist > maxR && maxR > 0) {
      m.x *= maxR / dist;
      m.z *= maxR / dist;
    }

    // Buoyancy vertical placement: Li floats high, K floats low, Ca sinks to floorY!
    const submergence = spec.sinks ? 1.0 : Math.min(0.92, spec.density_g_cm3);
    const centerY = !hasWater
      ? floorY + radius * 0.72
      : spec.sinks
        ? Math.min(surfaceY - radius * 0.5, floorY + radius * 0.78)
        : Math.max(floorY + radius * 0.72, surfaceY + radius * (1 - 2 * submergence));

    const showSliced = Boolean(slicedRef.current && slicedGeo && mass > 1e-10 && melt < 0.28);
    pelletRef.current.visible = mass > 1e-10 && !showSliced;
    pelletRef.current.position.set(m.x, centerY, m.z);
    if (melt > 0.25) {
      pelletRef.current.scale.set(radius * (1 + 0.14 * melt), radius * (1 - 0.16 * melt), radius * (1 + 0.14 * melt));
    } else {
      pelletRef.current.scale.set(radius * 1.12, radius * 0.76, radius * 0.96);
    }
    if (isReacting && !spec.sinks) {
      pelletRef.current.rotation.y = m.time * (species === 'K' ? 5.5 : 1.8);
    }
    if (slicedRef.current) {
      slicedRef.current.visible = showSliced;
      if (showSliced) {
        slicedRef.current.position.set(m.x, centerY, m.z);
        slicedRef.current.scale.setScalar(radius * 1.612);
        slicedRef.current.rotation.y = isReacting && !spec.sinks ? m.time * (species === 'K' ? 5.5 : 1.8) : 0.25;
      }
    }
    const mat = pelletRef.current.material as THREE.MeshStandardMaterial;
    mat.roughness = spec.roughnessSolid - melt * 0.18;

    if (meniscusRef.current) {
      meniscusRef.current.visible = hasWater && !spec.sinks && mass > 1e-10;
      meniscusRef.current.position.set(m.x, surfaceY + 0.002, m.z);
      meniscusRef.current.scale.setScalar(radius * 1.55);
    }

    // Wake trail: pink OH- trail with phenolphthalein (Li, K, Ca) OR milky Ca(OH)2 plume for Ca!
    const showTrail = hasWater && (hasIndicator || species === 'Ca');
    if (isReacting && showTrail && m.time - m.lastDrop >= 0.06 && dt > 0) {
      m.lastDrop = m.time;
      m.points.push({ x: m.x, z: m.z, age: 0 });
      if (m.points.length > TRAIL_COUNT) m.points.shift();
    }
    if (dt > 0) {
      for (const pt of m.points) pt.age += dt;
      m.points = m.points.filter(pt => pt.age < 2.4);
    }
    if (trailRef.current) {
      trailRef.current.visible = showTrail && m.points.length > 0;
      const trailMat = trailRef.current.material as THREE.MeshBasicMaterial;
      trailMat.color.set(hasIndicator ? '#ec4899' : spec.trailColor);
      const trailY = spec.sinks ? Math.min(surfaceY - 0.005, floorY + radius * 1.4) : surfaceY + 0.003;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const pt = m.points[i];
        scratch.rotation.set(-Math.PI / 2, 0, 0);
        scratch.position.set(pt?.x ?? 0, trailY, pt?.z ?? 0);
        const edge = pt ? Math.max(0, sodiumSurfaceRadius(v) - Math.hypot(pt.x, pt.z)) : 0;
        const size = pt ? Math.min(edge, 0.045 + pt.age * 0.075) * Math.sqrt(Math.max(0, 1 - pt.age / 2.4)) : 0;
        scratch.scale.setScalar(size);
        scratch.updateMatrix();
        trailRef.current.setMatrixAt(i, scratch.matrix);
      }
      trailRef.current.instanceMatrix.needsUpdate = true;
    }

    // Hydrogen gas bubble stream (for Ca: rises all the way from sunken granule to surfaceY!)
    if (bubblesRef.current) {
      const ratePackets_s = isReacting ? (species === 'K' ? 42 : species === 'Ca' ? 28 : 18) : 0;
      if (dt > 0) {
        m.gasCredit = ratePackets_s > 0 ? Math.min(BUBBLE_COUNT, m.gasCredit + ratePackets_s * dt) : 0;
      }
      const depth = Math.max(0, surfaceY - floorY);
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = m.gas[i];
        if (b.life > 0 && dt > 0) {
          b.age += dt;
          if (b.age >= b.life) b.life = 0;
        }
        if (!b.life && m.gasCredit >= 1 && dt > 0 && depth > 1e-4) {
          m.gasCredit -= 1;
          const angle = m.nextBubble++ * 2.39996;
          b.size = Math.min(radius * 0.22, 0.012, depth * 0.22);
          const spread = radius * 0.9 + b.size;
          b.x = m.x + Math.cos(angle) * spread;
          b.z = m.z + Math.sin(angle) * spread;
          const edge = Math.max(0, sodiumSurfaceRadius(v) - b.size);
          const d = Math.hypot(b.x, b.z);
          if (d > edge && d > 0) {
            b.x *= edge / d;
            b.z *= edge / d;
          }
          b.y = spec.sinks ? Math.min(surfaceY - b.size, centerY + radius * 0.5) : Math.max(floorY + b.size, surfaceY - radius * 0.9);
          b.age = 0;
          b.life = Math.max(0.06, (surfaceY - b.y) / (spec.sinks ? 0.22 : 0.16));
        }
        const phase = b.life > 0 ? b.age / b.life : 1;
        scratch.rotation.set(0, 0, 0);
        scratch.position.set(b.x, b.y + (surfaceY - b.y) * phase, b.z);
        const bSize = hasWater && b.life > 0 ? b.size * Math.sin(Math.PI * Math.min(1, phase * 0.92 + 0.08)) : 0;
        scratch.scale.setScalar(bSize);
        scratch.updateMatrix();
        bubblesRef.current.setMatrixAt(i, scratch.matrix);
      }
      bubblesRef.current.visible = hasWater && m.gas.some(b => b.life > 0);
      bubblesRef.current.instanceMatrix.needsUpdate = true;
    }

    // Potassium lilac autoignition flame, crackling H2+O2 sparks & point light
    const o2Frac = v.effectsEnvironment?.oxygenFraction ?? v.environment?.oxygenFraction ?? 0.2095;
    const airIgnition = species === 'K' && isReacting && dt > 0
      ? stepSodiumHydrogenAirIgnition(m.airMix, v, {
          dt,
          h2Rate_mol_s: Math.max(0.0008, (v.gasFlux?.generated_mol_s?.H2 ?? 0) * share || (mass / 39.098) * 0.22),
          meltFactor: melt,
          elapsed_s: m.time,
          species: 'K',
        })
      : null;
    const ignited = spec.autoIgnites && isReacting && !v.isSealed && o2Frac >= 0.12 && m.time > 0.08;
    if (flameRef.current && flameMaterial) {
      flameRef.current.visible = ignited;
      if (ignited) {
        const pulse = 1 + (airIgnition?.cracklePulse ?? 0) * 0.45;
        const flameScale = Math.max(0.18, radius * 4.8) * pulse;
        flameRef.current.position.set(m.x, surfaceY + 0.30 * flameScale, m.z);
        flameRef.current.scale.setScalar(flameScale);
        flameMaterial.uniforms.uTime.value = m.time;
        flameMaterial.uniforms.uIntensity.value = 1.65 + (airIgnition?.cracklePulse ?? 0) * 0.85;
      }
    }
    if (sparksRef.current) {
      if (airIgnition?.sparkBurst && dt > 0) {
        const spawnCount = 5 + Math.min(5, airIgnition.burstCount % 4);
        for (let k = 0; k < spawnCount; k++) {
          const idx = m.nextSpark++ % SPARK_COUNT;
          const sp = m.sparks[idx];
          const az = idx * 2.39996 + m.time * 9.7;
          const elev = 0.42 + ((idx * 37) % 100) / 130;
          const spd = 0.32 + ((idx * 53) % 100) / 120;
          sp.x = m.x + Math.cos(az) * radius * 0.7;
          sp.y = surfaceY + radius * 0.4;
          sp.z = m.z + Math.sin(az) * radius * 0.7;
          sp.vx = Math.cos(az) * spd;
          sp.vy = Math.sin(elev) * spd * 1.45;
          sp.vz = Math.sin(az) * spd;
          sp.size = 0.005 + ((idx * 19) % 10) * 0.0007;
          sp.age = 0;
          sp.life = 0.14 + ((idx * 23) % 10) * 0.018;
        }
        if (!state.isSimulationPaused && m.time - m.lastCrackle > 0.18) {
          labSound.playHydrogenCracklingPop(0.52);
          m.lastCrackle = m.time;
        }
      }
      let anySpark = false;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = m.sparks[i];
        if (sp.life > 0 && dt > 0) {
          sp.age += dt;
          sp.vy -= 2.4 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;
          if (sp.age >= sp.life || sp.y < surfaceY - 0.01) sp.life = 0;
        }
        const alive = sp.life > 0;
        if (alive) anySpark = true;
        const fade = alive ? 1 - sp.age / sp.life : 0;
        scratch.position.set(sp.x, sp.y, sp.z);
        scratch.rotation.set(0, Math.atan2(sp.vx, sp.vz), 0);
        scratch.scale.set(sp.size * fade, sp.size * fade, sp.size * (2.6 + fade * 2.2));
        scratch.updateMatrix();
        sparksRef.current.setMatrixAt(i, scratch.matrix);
      }
      sparksRef.current.visible = anySpark;
      sparksRef.current.instanceMatrix.needsUpdate = true;
    }
    if (lightRef.current) {
      lightRef.current.position.set(m.x, surfaceY + 0.12, m.z);
      const sparkBoost = (airIgnition?.cracklePulse ?? 0) * 1.6;
      lightRef.current.intensity = ignited ? 1.4 * (1 + Math.sin(m.time * 34) * 0.14) + sparkBoost : 0;
    }

    if (isReacting && !state.isSimulationPaused && !simRuntime && m.time - m.lastSound > 0.52) {
      labSound.playSodiumSizzlePop(species === 'K' ? 0.32 : 0.18, 0);
      m.lastSound = m.time;
    }
  });

  if (!vessel) return null;
  return (
    <group name={`alkali-contact-${species}-${vesselId}`}>
      <mesh ref={pelletRef} name={`alkali-metal-${species}`} geometry={geometry} castShadow dispose={null}>
        <meshStandardMaterial color={spec.metalColor} metalness={0.88} roughness={spec.roughnessSolid} />
      </mesh>
      {slicedGeo && slicedMats && (
        <mesh ref={slicedRef} name={`alkali-metal-${species}-sliced`} geometry={slicedGeo} material={slicedMats} visible={false} castShadow dispose={null} />
      )}
      <mesh ref={meniscusRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.55, 1, 32]} />
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.24} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={trailRef} args={[undefined, undefined, TRAIL_COUNT]} visible={false} frustumCulled={false}>
        <circleGeometry args={[1, 20]} />
        <meshBasicMaterial color={spec.trailColor} transparent opacity={species === 'Ca' ? 0.28 : 0.20} depthWrite={false} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={bubblesRef} args={[undefined, undefined, BUBBLE_COUNT]} visible={false} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.58} roughness={0.06} metalness={0.1} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={sparksRef} name={`alkali-h2o2-sparks-${species}`} args={[undefined, undefined, SPARK_COUNT]} visible={false} frustumCulled={false} renderOrder={6}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#f5d0fe" transparent opacity={0.96} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      {flameMaterial && (
        <mesh ref={flameRef} name={`alkali-flame-${species}`} material={flameMaterial} visible={false} dispose={null}>
          <coneGeometry args={[0.11, 0.68, 16, 20]} />
        </mesh>
      )}
      <pointLight ref={lightRef} color={spec.lightColor} intensity={0} distance={2.4} />
    </group>
  );
});
