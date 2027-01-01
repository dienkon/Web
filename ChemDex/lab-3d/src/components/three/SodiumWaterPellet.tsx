import type { SolidPiece } from '../../types/chemistry';
import { simulationFrameDt } from '../../core/clock';
import { hydrogenExhaustAnchor } from '../../engine/hydrogenExhaustCombustion';
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { reactionSimulationEngine } from '../../vfx/reactions/ReactionSimulationEngine';
import { isSodiumWaterReaction, sodiumPelletThermal, sodiumMetalMass, sodiumContactRegime } from '../../science/sodiumWater';
import { sodiumSurfaceRadius } from '../../science/vesselGeometry';
import { createSodiumMotion, stepSodiumMotion } from '../../science/sodiumMotion';
import { createHydrogenAirMixTracker, stepSodiumHydrogenAirIgnition, type HydrogenAirIgnitionState } from '../../science/sodiumHydrogenIgnition';
import { applySodiumPelletShape, sodiumPelletPlacement } from '../../vfx/geometry/sodiumPellet';
import { buildSlicedSpecimenGeometry } from '../../science/specimenSlicer';
import { getSolidMechanicalProfile } from '../../science/solidMechanicalProfile';
import { sodiumWaterGasMolesPerSecond } from '../../engine/sodiumWaterPlan';
import { createProceduralFlameMaterial } from '../../vfx/materials/flameShader';
import { getSoftParticleTexture } from '../../vfx/textures';
import { labSound } from '../../utils/audio';
import { vfxBus } from '../../vfx/bus';

const TRAIL_COUNT = 64;
const BUBBLE_COUNT = 32;
const SPARK_COUNT = 36;
const STEAM_COUNT = 26;

interface SparkParticle {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number; life: number; size: number;
}

interface SteamPuff {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number; life: number; size: number;
}

/**
 * All coordinates are vessel-local.
 * Renders physically faithful Na + H2O contact dynamics:
 *  - Rapid, chaotic Leidenfrost gas-jet skittering across the water meniscus
 *  - Silvery molten metallic sphere (m.p. 97.8 °C) shrinking with finite Na inventory
 *  - White steam / H2 aerosol wake + vivid magenta Phenolphthalein trail when present
 *  - Concurrent 2H2(g) + O2(g) -> 2H2O(g) air-pocket micro-ignitions:
 *      bright 589 nm Na D-line yellow-orange flame flashes, radial crackling sparks
 *      ("nổ xẹt xẹt"), and crisp crackle/pop audio (strictly gated on open O2 air!)
 */
export function SodiumWaterPellet({ vesselId, piece, index = 0, share = 1 }: {
  vesselId: string; piece?: SolidPiece; index?: number; share?: number;
}) {
  const visualStore = useVesselVisualStore(), visualRuntime = useVesselVisualRuntime();
  const vessel = useVesselVisualState(state => state.vessels[vesselId]);
  const pellet = useRef<THREE.Mesh>(null);
  const slicedPellet = useRef<THREE.Mesh>(null);
  const meniscus = useRef<THREE.Mesh>(null);
  const trail = useRef<THREE.InstancedMesh>(null);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const steam = useRef<THREE.InstancedMesh>(null);
  const flame = useRef<THREE.Mesh>(null);
  const flashSphere = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);

  const motion = useMemo(() => ({
    x: 0, z: 0, time: 0, lastDrop: 0, lastSteam: 0, lastSound: 0, lastRipple: 0, lastMelt: -1,
    recoil: createSodiumMotion(vesselId),
    airMix: createHydrogenAirMixTracker(vesselId),
    sampleRevision: -1,
    gasCredit: 0, nextBubble: 0, nextSpark: 0, nextSteam: 0,
    gas: Array.from({ length: BUBBLE_COUNT }, () => ({ x: 0, z: 0, y: 0, size: 0, age: 0, life: 0 })),
    sparkPool: Array.from({ length: SPARK_COUNT }, (): SparkParticle => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0, size: 0 })),
    steamPool: Array.from({ length: STEAM_COUNT }, (): SteamPuff => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0, size: 0 })),
    points: [] as { x: number; z: number; age: number }[],
  }), [vesselId]);

  const scratch = useMemo(() => new THREE.Object3D(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const velDir = useMemo(() => new THREE.Vector3(), []);
  const geometry = useMemo(() => new THREE.BufferGeometry(), []);
  const preparedNa = piece ? piece.profile : vessel?.preparedSolidProfiles?.Na;
  const slicedGeometry = useMemo(() => {
    if (!preparedNa?.polygon || !preparedNa.cutEdges || preparedNa.polygon.length < 3) return null;
    return buildSlicedSpecimenGeometry(preparedNa.polygon, preparedNa.cutEdges, preparedNa.thicknessRatio ?? 0.72, true);
  }, [preparedNa?.polygon, preparedNa?.cutEdges, preparedNa?.thicknessRatio]);
  const slicedMaterials = useMemo(() => {
    if (!slicedGeometry) return null;
    const prof = getSolidMechanicalProfile('Na');
    return [
      new THREE.MeshStandardMaterial({ color: prof.oxidizedColor, roughness: 0.54, metalness: 0.56 }),
      new THREE.MeshStandardMaterial({ color: prof.freshCutColor, roughness: 0.06, metalness: 0.98, envMapIntensity: 2.2 }),
    ];
  }, [slicedGeometry]);
  useEffect(() => () => {
    slicedGeometry?.dispose();
    slicedMaterials?.forEach(m => m.dispose());
  }, [slicedGeometry, slicedMaterials]);
  // Authentic Sodium D-line (589.0 / 589.6 nm) golden-yellow flame palette
  const flameMaterial = useMemo(() => createProceduralFlameMaterial({
    baseColor: [1.0, 0.54, 0.08],
    coreColor: [1.0, 0.95, 0.34],
    tipColor: [1.0, 0.68, 0.14],
    alphaScale: 0.78,
  }), []);
  const softTex = useMemo(() => (typeof document !== 'undefined' ? getSoftParticleTexture(128) : null), []);

  useEffect(() => () => {
    geometry.dispose();
    flameMaterial.dispose();
  }, [geometry, flameMaterial]);

  useFrame(({ camera }, delta) => {
    const state = visualStore.getState();
    const v = state.vessels[vesselId];
    if (!v || !pellet.current) return;
    const kinetics = state.activeKinetics[vesselId];
    const runtime = visualRuntime?.externallyStepped ? undefined : reactionSimulationEngine.getRuntime(vesselId);
    const data = !piece && isSodiumWaterReaction(runtime?.reactionId) ? runtime?.customData : undefined;

    if (v.isShattered) {
      pellet.current.visible = false;
      if (slicedPellet.current) slicedPellet.current.visible = false;
      if (meniscus.current) meniscus.current.visible = false;
      if (flame.current) flame.current.visible = false;
      if (flashSphere.current) flashSphere.current.visible = false;
      if (bubbles.current) bubbles.current.visible = false;
      if (sparks.current) sparks.current.visible = false;
      if (steam.current) steam.current.visible = false;
      if (trail.current) trail.current.visible = false;
      if (light.current) light.current.intensity = 0;
      return;
    }

    const mass = piece?.mass_g ?? sodiumMetalMass(v);
    const active = isSodiumWaterReaction(kinetics?.reactionId) && (kinetics?.progress ?? 1) < 1;
    const hasIndicator = v.contents.some(item => item.formula === 'Phenolphthalein' && item.moles > 1e-12);
    const paused = state.isSimulationPaused;
    const dt = simulationFrameDt(delta, state);
    const m = motion;

    if (m.sampleRevision !== (v.effectSampleRevision ?? 0)) {
      m.sampleRevision = v.effectSampleRevision ?? 0;
      m.recoil = createSodiumMotion(`${piece?.id ?? vesselId}:${m.sampleRevision}`);
      m.airMix = createHydrogenAirMixTracker(`${piece?.id ?? vesselId}:${m.sampleRevision}`);
      m.x = m.z = 0;
      m.time = 0;
      m.points = [];
      m.gasCredit = 0;
      for (const bubble of m.gas) bubble.life = 0;
      for (const sp of m.sparkPool) sp.life = 0;
      for (const st of m.steamPool) st.life = 0;
    }

    m.time += dt;
    const initialMass = piece ? piece.initial_g : kinetics?.surfaceReferenceMass_g && kinetics.surfaceReferenceMass_g > 0
      ? kinetics.surfaceReferenceMass_g
      : kinetics?.initialVesselBaseline
        ? sodiumMetalMass(kinetics.initialVesselBaseline)
        : mass;
    const reactedFraction = initialMass > 0 ? Math.max(0, Math.min(1, 1 - mass / initialMass)) : 0;
    const thermal = sodiumPelletThermal(reactedFraction, v.temperature_c, v.environment?.airSpeed_m_s);
    const melt = active ? (data?.meltFactor ?? thermal.meltFactor) : 0;
    const body = sodiumPelletPlacement(v, mass, melt);
    const { radius, surface, floor, hasWater } = body;

    const h2Rate_mol_s = active && hasWater && kinetics ? share * sodiumWaterGasMolesPerSecond(kinetics) : 0;
    const airIgnition: HydrogenAirIgnitionState = data?.airHydrogenIgnition
      ?? stepSodiumHydrogenAirIgnition(m.airMix, v, {
        dt,
        h2Rate_mol_s,
        meltFactor: melt,
        elapsed_s: m.time,
        species: 'Na',
      });

    const externalPower_W = share * (v.hydrogenCombustion?.power_W ?? 0);
    const externalIgnited = active && hasWater && !v.isSealed && v.hydrogenCombustion?.burning === true && externalPower_W > 0;
    const flameVisible = active && hasWater && (externalIgnited || airIgnition.active);

    const maxRadius = Math.max(0, sodiumSurfaceRadius(v) - body.horizontalRadius);
    if (data && typeof data.x === 'number' && typeof data.z === 'number' && hasWater) {
      m.x = data.x;
      m.z = data.z;
    } else if (active && hasWater) {
      if (sodiumContactRegime(kinetics?.initialVesselBaseline ?? v) !== 'disruptive') {
        stepSodiumMotion(m.recoil, dt, maxRadius, 1.35 + melt * 1.15);
      }
      m.x = m.recoil.x;
      m.z = m.recoil.z;
    } else if (!hasWater) {
      const offset = Math.min(maxRadius, Math.sqrt(index) * radius * 2.6);
      m.x = offset * Math.cos(index * 2.4);
      m.z = offset * Math.sin(index * 2.4);
    }
    const distance = Math.hypot(m.x, m.z);
    if (distance > maxRadius && maxRadius > 0) {
      m.x *= maxRadius / distance;
      m.z *= maxRadius / distance;
    }

    // 1. Silvery molten sodium sphere / exact sliced solid block (before melting)
    // After breakup the remaining metal is dispersed, no longer a single
    // intact pellet. Keep the chemical ledger in charge of the residual mass.
    const disrupted = v.isShattered || (active && kinetics?.initialVesselBaseline &&
      sodiumContactRegime(kinetics.initialVesselBaseline) === 'disruptive' &&
      (v.isExplosion || reactedFraction >= .5));
    const showSliced = !disrupted && Boolean(slicedPellet.current && slicedGeometry && mass > 1e-10 && melt < 0.28);
    pellet.current.visible = mass > 1e-10 && !showSliced && !disrupted;
    const jitterY = active && hasWater ? Math.sin(m.time * 42) * 0.0025 * (0.4 + melt) : 0;
    pellet.current.position.set(m.x, body.centerY + jitterY, m.z);
    pellet.current.scale.setScalar(radius);
    pellet.current.rotation.y = active ? m.time * (4 + melt * 14) : 0;
    pellet.current.rotation.x = active && melt > 0.2 ? Math.sin(m.time * 18) * 0.22 : 0;
    if (slicedPellet.current) {
      slicedPellet.current.visible = showSliced;
      if (showSliced) {
        // Volume of sphere radius r is (4/3)*pi*r^3 => unit-volume mesh scale = r * cbrt(4*pi/3) ~= 1.612 * r
        slicedPellet.current.position.set(m.x, body.centerY + jitterY, m.z);
        slicedPellet.current.scale.setScalar(radius * 1.612);
        slicedPellet.current.rotation.y = active ? m.time * 4 : 0.25;
      }
    }
    if (Math.abs(melt - m.lastMelt) > 1e-3) {
      applySodiumPelletShape(geometry, body.shape);
      m.lastMelt = melt;
    }
    const material = pellet.current.material as THREE.MeshStandardMaterial;
    material.roughness = Math.max(0.06, 0.30 - melt * 0.24);
    material.emissive.set('#ff9a1a');
    material.emissiveIntensity = flameVisible ? 0.18 + airIgnition.cracklePulse * 0.55 : 0;

    // 2. Meniscus indentation + lively surface ripples behind the darting bead
    if (meniscus.current) {
      meniscus.current.visible = !disrupted && hasWater && mass > 1e-10;
      meniscus.current.position.set(m.x, surface + 0.002, m.z);
      meniscus.current.scale.setScalar(radius * (1.55 + Math.sin(m.time * 24) * 0.12));
    }
    if (active && hasWater && dt > 0 && !visualRuntime?.externallyStepped && m.time - m.lastRipple >= 0.085) {
      m.lastRipple = m.time;
      vfxBus.emit('surface:ripple', {
        vesselId,
        localPoint: [m.x, surface, m.z],
        intensity: Math.min(0.78, 0.28 + melt * 0.32 + airIgnition.cracklePulse * 0.22),
      });
    }

    // 3. Swirling vivid magenta Phenolphthalein wake (ONLY when Phenolphthalein is present)
    if (active && hasWater && hasIndicator && m.time - m.lastDrop >= 0.032 && dt > 0) {
      m.lastDrop = m.time;
      m.points.push({ x: m.x, z: m.z, age: 0 });
      if (m.points.length > TRAIL_COUNT) m.points.shift();
    }
    for (const point of m.points) point.age += dt;
    m.points = m.points.filter(point => point.age < 2.6);
    if (trail.current) {
      trail.current.visible = hasWater && hasIndicator && m.points.length > 0;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const point = m.points[i];
        scratch.rotation.set(-Math.PI / 2, 0, 0);
        scratch.position.set(point?.x ?? 0, surface + 0.003, point?.z ?? 0);
        const edge = point ? Math.max(0, sodiumSurfaceRadius(v) - Math.hypot(point.x, point.z)) : 0;
        const size = point ? Math.min(edge, 0.042 + point.age * 0.095) * Math.sqrt(Math.max(0, 1 - point.age / 2.6)) : 0;
        scratch.scale.setScalar(size);
        scratch.updateMatrix();
        trail.current.setMatrixAt(i, scratch.matrix);
      }
      trail.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Vigorous H2 gas micro-bubbles under the Leidenfrost cushion
    if (bubbles.current) {
      const gasMl_s = h2Rate_mol_s * 82.057 * (v.temperature_c + 273.15) / (v.environment?.pressure_atm ?? 1);
      m.gasCredit = gasMl_s > 0 ? Math.min(BUBBLE_COUNT, m.gasCredit + gasMl_s / 0.04 * dt) : 0;
      const depth = Math.max(0, surface - floor);
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const bubble = m.gas[i];
        if (bubble.life > 0) { bubble.age += dt; if (bubble.age >= bubble.life) bubble.life = 0; }
        if (!bubble.life && m.gasCredit >= 1 && dt > 0 && depth > 1e-6) {
          m.gasCredit -= 1;
          const angle = m.nextBubble++ * 2.39996;
          bubble.size = Math.min(radius * 0.22, 0.014, depth * 0.24);
          const spread = body.horizontalRadius + bubble.size;
          bubble.x = m.x + Math.cos(angle) * spread;
          bubble.z = m.z + Math.sin(angle) * spread;
          const d = Math.hypot(bubble.x, bubble.z), edge = Math.max(0, sodiumSurfaceRadius(v) - bubble.size);
          if (d > edge && d > 0) { bubble.x *= edge / d; bubble.z *= edge / d; }
          bubble.y = Math.max(floor + bubble.size, Math.min(surface - bubble.size, body.bottomY + radius * 0.25));
          bubble.age = 0;
          bubble.life = Math.max(0.025, (surface - bubble.y) / 0.22);
        }
        const phase = bubble.life > 0 ? bubble.age / bubble.life : 1;
        scratch.rotation.set(0, 0, 0);
        scratch.position.set(bubble.x, bubble.y + (surface - bubble.y) * phase, bubble.z);
        const bubbleSize = hasWater && bubble.life > 0 ? bubble.size * Math.sin(Math.PI * phase) : 0;
        scratch.scale.setScalar(bubbleSize);
        scratch.updateMatrix();
        bubbles.current.setMatrixAt(i, scratch.matrix);
      }
      bubbles.current.visible = hasWater && m.gas.some(bubble => bubble.life > 0);
      bubbles.current.instanceMatrix.needsUpdate = true;
    }

    // 5. White steam / H2 aerosol wake puffs trailing behind the skittering sodium bead
    if (steam.current) {
      if (active && hasWater && dt > 0 && m.time - m.lastSteam >= 0.045) {
        m.lastSteam = m.time;
        const slot = m.steamPool[m.nextSteam++ % STEAM_COUNT];
        slot.x = m.x + (Math.random() - 0.5) * radius * 0.9;
        slot.y = surface + radius * 0.6;
        slot.z = m.z + (Math.random() - 0.5) * radius * 0.9;
        slot.vx = (Math.random() - 0.5) * 0.22;
        slot.vy = 0.48 + Math.random() * 0.34;
        slot.vz = (Math.random() - 0.5) * 0.22;
        slot.age = 0;
        slot.life = 0.55 + Math.random() * 0.35;
        slot.size = Math.max(0.055, radius * 1.45);
      }
      let aliveSteam = 0;
      for (let i = 0; i < STEAM_COUNT; i++) {
        const p = m.steamPool[i];
        if (p.life > 0) {
          p.age += dt;
          if (p.age >= p.life) {
            p.life = 0;
          } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.vx *= Math.exp(-dt * 2.2);
            p.vz *= Math.exp(-dt * 2.2);
            const f = p.age / p.life;
            const s = p.size * (0.65 + f * 1.9) * Math.sin(Math.PI * Math.min(1, f));
            scratch.position.set(p.x, p.y, p.z);
            scratch.quaternion.copy(camera.quaternion);
            scratch.scale.setScalar(Math.max(0.0001, s));
            scratch.updateMatrix();
            steam.current.setMatrixAt(aliveSteam++, scratch.matrix);
          }
        }
      }
      steam.current.count = aliveSteam;
      steam.current.visible = aliveSteam > 0;
      if (aliveSteam > 0) {
        steam.current.instanceMatrix.needsUpdate = true;
        const smat = steam.current.material as THREE.MeshBasicMaterial;
        smat.color.set(flameVisible ? '#f5d2b5' : '#e8ecf0');
      }
    }

    // 6. Concurrent 2H2(g) + O2(g) -> 2H2O(g) crackling radial sparks ("nổ xẹt xẹt")!
    if (sparks.current) {
      if (flameVisible && dt > 0 && (airIgnition.sparkBurst || (externalIgnited && Math.random() < dt * 8))) {
        const burstSparks = airIgnition.sparkBurst ? 7 : 3;
        for (let b = 0; b < burstSparks; b++) {
          const sp = m.sparkPool[m.nextSpark++ % SPARK_COUNT];
          const theta = Math.random() * Math.PI * 2;
          const elev = 0.25 + Math.random() * 0.95;
          const spd = 1.2 + Math.random() * 2.4;
          sp.x = m.x;
          sp.y = surface + radius * 0.7;
          sp.z = m.z;
          sp.vx = Math.cos(theta) * Math.cos(elev) * spd;
          sp.vy = Math.sin(elev) * spd + 0.55;
          sp.vz = Math.sin(theta) * Math.cos(elev) * spd;
          sp.age = 0;
          sp.life = 0.16 + Math.random() * 0.22;
          sp.size = 0.012 + Math.random() * 0.011;
        }
        if (!paused) {
          labSound.playHydrogenCracklingPop(0.55 + airIgnition.cracklePulse * 0.45);
        }
      }
      let aliveSparks = 0;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = m.sparkPool[i];
        if (sp.life > 0) {
          sp.age += dt;
          if (sp.age >= sp.life) {
            sp.life = 0;
          } else {
            sp.vy -= 5.8 * dt; // crisp gravity arc
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.z += sp.vz * dt;
            const fade = Math.max(0, 1 - sp.age / sp.life);
            velDir.set(sp.vx, sp.vy, sp.vz);
            const speed = velDir.length();
            if (speed > 1e-4) velDir.divideScalar(speed);
            else velDir.copy(upAxis);
            scratch.position.set(sp.x, sp.y, sp.z);
            scratch.quaternion.setFromUnitVectors(upAxis, velDir);
            // Elongated hot glowing spark streak aligned along flight velocity
            scratch.scale.set(sp.size * fade, sp.size * (3.2 + speed * 2.2) * fade, sp.size * fade);
            scratch.updateMatrix();
            sparks.current.setMatrixAt(aliveSparks++, scratch.matrix);
          }
        }
      }
      sparks.current.count = aliveSparks;
      sparks.current.visible = aliveSparks > 0;
      if (aliveSparks > 0) sparks.current.instanceMatrix.needsUpdate = true;
    }

    // 7. Sodium D-line (589 nm) golden-yellow flame & micro-explosion flash core
    if (flame.current) {
      flame.current.visible = flameVisible;
      if (flameVisible) {
        const intensity = externalIgnited
          ? Math.max(airIgnition.flameIntensity, Math.min(2.4, externalPower_W / 65))
          : airIgnition.flameIntensity;
        const baseScale = externalIgnited
          ? Math.max(0.45, 0.72 * Math.cbrt(Math.max(10, externalPower_W) / 75))
          : Math.max(0.32, Math.min(0.78, radius * 5.2 + airIgnition.cracklePulse * 0.28));
        if (externalIgnited && !airIgnition.active) {
          const [ex, ey, ez] = hydrogenExhaustAnchor(v, [m.x, m.z]);
          flame.current.position.set(ex, ey + 0.30 * baseScale, ez);
        } else {
          // Localized yellow-orange flame dancing directly atop the skittering molten sodium bead
          flame.current.position.set(m.x, surface + radius * 0.7 + 0.24 * baseScale, m.z);
        }
        const flicker = 0.92 + Math.sin(m.time * 48) * 0.14 + airIgnition.cracklePulse * 0.35;
        flame.current.scale.set(baseScale * flicker, baseScale * (1.05 + airIgnition.cracklePulse * 0.45), baseScale * flicker);
        flameMaterial.uniforms.uTime.value = m.time;
        flameMaterial.uniforms.uIntensity.value = Math.min(2.5, Math.max(0.55, intensity));
      }
    }

    if (flashSphere.current) {
      const showFlash = flameVisible && airIgnition.cracklePulse > 0.22;
      flashSphere.current.visible = showFlash;
      if (showFlash) {
        const p = airIgnition.cracklePulse;
        flashSphere.current.position.set(m.x, surface + radius * 0.95, m.z);
        flashSphere.current.scale.setScalar(Math.max(0.05, radius * (2.1 + p * 2.8)));
        (flashSphere.current.material as THREE.MeshBasicMaterial).opacity = Math.min(0.82, p * 0.85);
      }
    }

    if (light.current) {
      if (flameVisible) {
        light.current.position.set(m.x, surface + 0.18, m.z);
        const flicker = 1 + Math.sin(m.time * 38) * 0.16;
        light.current.intensity = (0.55 + airIgnition.flameIntensity * 0.55 + airIgnition.cracklePulse * 1.45) * flicker;
        light.current.distance = 2.8;
      } else {
        light.current.intensity = 0;
      }
    }

    if (active && hasWater && !paused && !runtime && m.time - m.lastSound > 0.34 && !v.isShattered) {
      labSound.playSodiumSizzlePop(0.32, flameVisible ? 0.82 : 0.35);
      m.lastSound = m.time;
    }
  });

  if (!vessel) return null;
  return <group name={`sodium-contact-${vesselId}`}>
    <mesh ref={pellet} name="sodium-metal" geometry={geometry} castShadow dispose={null}>
      <meshStandardMaterial color="#cfd5dc" metalness={0.96} roughness={0.22} />
    </mesh>
    {slicedGeometry && slicedMaterials && (
      <mesh ref={slicedPellet} name="sodium-metal-sliced" geometry={slicedGeometry} material={slicedMaterials} visible={false} castShadow dispose={null} />
    )}
    <mesh ref={meniscus} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[0.52, 1, 32]} />
      <meshBasicMaterial color="#d2e4ee" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <instancedMesh ref={trail} args={[undefined, undefined, TRAIL_COUNT]} visible={false} frustumCulled={false} renderOrder={4}>
      <circleGeometry args={[1, 20]} />
      <meshBasicMaterial color="#d42b9e" transparent opacity={0.34} depthWrite={false} side={THREE.DoubleSide} />
    </instancedMesh>
    <instancedMesh ref={bubbles} args={[undefined, undefined, BUBBLE_COUNT]} visible={false} frustumCulled={false} renderOrder={4}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.62} roughness={0.05} metalness={0.08} depthWrite={false} />
    </instancedMesh>
    <instancedMesh ref={steam} args={[undefined, undefined, STEAM_COUNT]} visible={false} frustumCulled={false} renderOrder={5}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={softTex ?? undefined} color="#e8ecf0" transparent opacity={0.36} depthWrite={false} side={THREE.DoubleSide} />
    </instancedMesh>
    <instancedMesh ref={sparks} name="sodium-h2o2-sparks" args={[undefined, undefined, SPARK_COUNT]} visible={false} frustumCulled={false} renderOrder={6}>
      <cylinderGeometry args={[0.35, 1, 1, 5]} />
      <meshBasicMaterial color="#fff37a" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
    <mesh ref={flashSphere} name="sodium-h2o2-flash" visible={false} renderOrder={6}>
      <sphereGeometry args={[1, 12, 10]} />
      <meshBasicMaterial color="#ffbe3b" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    <mesh ref={flame} name="sodium-hydrogen-flame" material={flameMaterial} visible={false} renderOrder={6} dispose={null}>
      <coneGeometry args={[0.12, 0.62, 16, 20]} />
    </mesh>
    <pointLight ref={light} color="#ffbe3b" intensity={0} distance={2.8} />
  </group>;
}
