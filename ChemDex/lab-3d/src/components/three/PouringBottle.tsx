import { simulationFrameDt } from '../../core/clock';
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore, getChemical, getSolidMorphology, SolidMorphology } from '../../store/useAppStore';
import { labSound } from '../../utils/audio';
import { vfxBus } from '../../vfx/bus';
import { useQualityStore } from '../../vfx/quality';
import { getGlassMaterials, createVesselLatheGeometry } from '../../vfx/materials/glass';
import { getReagentBottleLabelTexture, getSoftParticleTexture } from '../../vfx/textures';
import { vesselWorldLiquidSurfaceY } from '../../science/vesselGeometry';
import { dropSchedule, landedScheduledDropFraction, SCENE_GRAVITY, STOCK_RELEASE_START_S, STOCK_RELEASE_END_S } from '../../handling/doseTiming';
import { verticalDropFlight, dropFlightPosition, STOCK_DROPPER_TIP_LOCAL_Y, type VerticalDropFlight } from '../../handling/dropFlight';
import { liquidDosePlan, liquidDropAmount, volumeDropRadius_scene } from '../../handling/liquidDosePlan';
import { createStockSolidGeometry, stockSolidChunkCount } from './stockSolidGeometry';
import { stockSolidMaterial } from '../../science/stockAppearance';
import { liquidOpacity } from '../../science/liquidOptics';
import { getWorldVesselProfile } from '../../pour/physics/profiles';
import { vesselBodyTransform } from '../../science/vesselScale';
import { VesselBodyScale } from './VesselBodyScale';
import type { StockContactBirth } from '../../physical/stockTypes';
import { scenePointToSI, METERS_PER_SCENE_UNIT } from '../../science/sceneUnits';
import { planSolidStockDose, solidStockFlightPosition, type SolidStockDose, type SolidStockFlight } from '../../handling/solidStockDose';
import { stockLiquidTarget, stockBottleDosePose, stockTargetLiquidPacket, stockTargetArrivedFraction,
  STOCK_BOTTLE_CLEARANCE, STOCK_BOTTLE_OUTLET_LOCAL_Y, type StockLiquidTarget } from '../../handling/stockDoseTarget';
import { isAmberReagentBottle, resolveContactPlumeColor } from '../../vfx/substanceReactionEffects';

// Reagent bottle glass materials: clear borosilicate & amber UV-protective laboratory glass
const reagentBottleGlass = new THREE.MeshPhysicalMaterial({
  color: '#f8fafc',
  transparent: true,
  opacity: 0.30,
  roughness: 0.06,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  depthWrite: false,
});

const amberBottleGlass = new THREE.MeshPhysicalMaterial({
  color: '#92400e',
  transparent: true,
  opacity: 0.56,
  roughness: 0.12,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05,
  depthWrite: false,
});

const _scratchMat4 = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();

// Module-level shared static geometries & materials so mounting AddingAnimation
// creates ZERO GPU buffers on every liquid pour or solid drop!
const SPATULA_BLADE_GEO = new THREE.BoxGeometry(1.5, 0.035, 0.16);
const SPATULA_BLADE_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.18 });
const DROPPER_BULB_GEO = new THREE.SphereGeometry(0.18, 16, 16);
const DROPPER_BULB_MAT = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
const DROPPER_TUBE_GEO = new THREE.CylinderGeometry(0.045, 0.045, 1.5, 16);
const DROPPER_TIP_GEO = new THREE.CylinderGeometry(0.045, 0.015, 0.25, 16);
const DROPPER_LIQUID_GEO = new THREE.CylinderGeometry(0.038, 0.038, 0.9, 16);
const UNIT_SPHERE_12_GEO = new THREE.SphereGeometry(1, 12, 12);
const UNIT_SPHERE_14_GEO = new THREE.SphereGeometry(1, 14, 14);
const BOTTLE_BODY_GEO = new THREE.CylinderGeometry(0.34, 0.38, 1.15, 24);
const BOTTLE_NECK_GEO = new THREE.CylinderGeometry(0.12, 0.28, 0.38, 24);
const BOTTLE_RIM_GEO = new THREE.TorusGeometry(0.11, 0.022, 8, 24);
const BOTTLE_LIQUID_GEO = new THREE.CylinderGeometry(0.31, 0.35, 0.85, 24);
const BOTTLE_LABEL_GEO = new THREE.CylinderGeometry(0.365, 0.375, 0.44, 20, 1, true, 0, Math.PI * 0.84);
const RIPPLE_SMALL_GEO = new THREE.CircleGeometry(0.32, 24);
const RIPPLE_LARGE_GEO = new THREE.CircleGeometry(0.95, 24);

function primaryHazardKind(hazards?: string[]): 'toxic' | 'corrosive' | 'flammable' | 'oxidizer' | 'safe' {
  if (!hazards || hazards.length === 0) return 'safe';
  if (hazards.includes('corrosive')) return 'corrosive';
  if (hazards.includes('flammable') || hazards.includes('reactive_water')) return 'flammable';
  if (hazards.includes('oxidizer')) return 'oxidizer';
  if (hazards.includes('toxic') || hazards.includes('health_hazard')) return 'toxic';
  return 'safe';
}

/**
 * REAGENT DISPENSING ANIMATION (Chemical Bottle, Indicator Dropper, or Solid Spatula)
 */
export const AddingAnimation = React.memo(function AddingAnimation({
  doseId,
  chemical,
  targetId,
  amount = 20,
  onComplete
}: {
  doseId: number;
  chemical: string;
  targetId: string;
  amount?: number;
  onComplete: () => void;
}) {
  const chemData = getChemical(chemical);
  const color = chemData.color || '#38bdf8';
  const type = chemData.type;
  const isDropper = chemData.type === 'liquid' && liquidDosePlan(amount).mode === 'dropper';
  const isAmber = type === 'liquid' && !isDropper && isAmberReagentBottle(chemical);
  const morphology: SolidMorphology = getSolidMorphology(chemical);

  const labelTexture = useMemo(() => {
    if (type !== 'liquid' || isDropper || typeof document === 'undefined') return null;
    return getReagentBottleLabelTexture(chemData.name_en || chemical, chemData.formula || chemical, primaryHazardKind(chemData.hazards));
  }, [type, isDropper, chemData.name_en, chemData.formula, chemData.hazards, chemical]);
  const softGlowTexture = useMemo(() => (typeof document !== 'undefined' ? getSoftParticleTexture(128) : null), []);

  const groupRef = useRef<THREE.Group>(null);
  const streamRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const dropRef = useRef<THREE.Mesh>(null);
  const bulbRef = useRef<THREE.Mesh>(null);
  const pendantRef = useRef<THREE.Mesh>(null);
  const pipetteLiquidRef = useRef<THREE.Mesh>(null);
  const bottleLiquidRef = useRef<THREE.Mesh>(null);
  const solidInstancedRef = useRef<THREE.InstancedMesh>(null);
  const elapsedTime = useRef(0);
  const soundPlayedRef = useRef(false);
  const lastDropIndexRef = useRef(-1);
  const lastDropImpactIndexRef = useRef(-1);
  const lastStreamPulseAtRef = useRef(-Infinity);
  const lastSolidImpactSoundAtRef = useRef(-Infinity);
  const lastContactFraction = useRef(0);
  const deliveryRef = useRef<Promise<void>>(Promise.resolve());
  const completingRef = useRef(false);
  const stockStreamGeometry = useMemo(() => new THREE.CylinderGeometry(0.03, 0.03, 1, 12, 24, true), []);
  useEffect(() => () => stockStreamGeometry.dispose(), [stockStreamGeometry]);

  // Primitive selectors prevent AddingAnimation from re-rendering on every liquid/solid arrival tick!
  const targetX = useAppStore(state => state.vessels[targetId]?.position[0] ?? 0);
  const targetY = useAppStore(state => state.vessels[targetId]?.position[1] ?? -0.135);
  const targetZ = useAppStore(state => state.vessels[targetId]?.position[2] ?? 0);
  const targetType = useAppStore(state => state.vessels[targetId]?.type || 'beaker');
  const targetCapacity = useAppStore(state => state.vessels[targetId]?.capacity_ml);
  const targetProfile = getWorldVesselProfile(targetType, targetCapacity);
  const mouthRadius = targetProfile.mouthR;
  const dropFlightRef = useRef<VerticalDropFlight | null>(null);
  const liquidTargetRef = useRef<StockLiquidTarget | null>(null);
  const payloadRef = useRef<THREE.Group>(null);
  const payloadMeshRef = useRef<THREE.InstancedMesh>(null);
  const solidGeometry = useMemo(() => type === 'solid' ? createStockSolidGeometry(morphology, chemical) : null,
    [type, morphology, chemical]);
  useEffect(() => () => solidGeometry?.dispose(), [solidGeometry]);
  const solidMaterial = stockSolidMaterial(chemData, morphology);

  const solidChunkCount = stockSolidChunkCount(morphology);
  const solidDose = useRef<SolidStockDose | null>(null);
  const solidFlights = useRef(new Map<number, SolidStockFlight>());
  const solidArrivals = useRef(new Set<number>());

  useFrame((_state, delta) => {
    const live = useAppStore.getState();
    if (completingRef.current) return;
    const receiver = live.vessels[targetId];
    if (!receiver || receiver.isShattered || receiver.isSealed) { onComplete(); return; }
    if (live.isSimulationPaused) return;
    elapsedTime.current += simulationFrameDt(delta, live);
    const elapsed = elapsedTime.current;
    const time = elapsed;
    const deliver = (fraction: number, contacts?: StockContactBirth[]) => {
      if (fraction <= lastContactFraction.current) return;
      lastContactFraction.current = fraction;
      deliveryRef.current = live.advancePourContact(doseId, fraction, contacts);
    };
    // A cloud/local resolver can finish after the last visual contact. Retain
    // the dose until its serialized writes have drained; a no-op contact must
    // not replace that pending promise with an already-resolved one.
    const complete = () => {
      if (lastContactFraction.current < 1) return;
      completingRef.current = true;
      void deliveryRef.current.then(onComplete);
    };

    // Each finite grain follows the same captured flight in the animation
    // and its contact receipt. The mechanical solver owns it after contact.
    if (type === 'solid') {
      if (!groupRef.current) return;
      if (!solidDose.current) solidDose.current = planSolidStockDose(receiver, chemical, amount);
      const plan = solidDose.current;
      if (!plan) { completingRef.current = true; onComplete(); return; }
      const releaseCount = plan.flights.filter(flight => elapsed >= flight.releaseAt).length;
      if (solidFlights.current.size < releaseCount) {
        // Capture the current receiving surface at release; later inventory
        // changes cannot move a grain that is already airborne.
        const current = planSolidStockDose(receiver, chemical, amount);
        if (!current) { completingRef.current = true; onComplete(); return; }
        for (let i = 0; i < releaseCount; i++) if (!solidFlights.current.has(i))
          solidFlights.current.set(i, current.flights[i]);
      }
      const arrived = [...solidFlights.current.entries()].filter(([, flight]) => elapsed >= flight.releaseAt + flight.flightTime);
      const newlyArrivedLiquid: SolidStockFlight[] = [];
      const contacts = arrived.filter(([index]) => !solidArrivals.current.has(index)).map(([index, flight]): StockContactBirth => {
        solidArrivals.current.add(index);
        if (flight.contactKind === 'liquid') newlyArrivedLiquid.push(flight);
        return ({
          mass_g: flight.mass_g, position_m: scenePointToSI(flight.contact), rotation: [...flight.rotation],
          velocity_m_s: [0, -SCENE_GRAVITY * flight.flightTime * METERS_PER_SCENE_UNIT, 0],
          angularVelocity_rad_s: [0, 0, 0],
        });
      });
      if (newlyArrivedLiquid.length > 0) {
        const hit = newlyArrivedLiquid[0];
        const hitPos: [number, number, number] = [hit.contact[0], hit.liquidSurfaceY ?? hit.contact[1], hit.contact[2]];
        const splashColor = resolveContactPlumeColor(chemical, receiver, receiver.liquidColor || '#e2f1fc') || receiver.liquidColor || '#e2f1fc';
        vfxBus.emit('pour:impact', {
          targetId,
          position: hitPos,
          color: splashColor,
          volume_ml: Math.min(2.5, 0.35 + newlyArrivedLiquid.length * 0.25),
        });
        vfxBus.emit('surface:ripple', {
          vesselId: targetId,
          worldPoint: hitPos,
          intensity: Math.min(0.75, 0.28 + newlyArrivedLiquid.length * 0.1),
        });
        if (elapsed - lastSolidImpactSoundAtRef.current >= 0.09) {
          lastSolidImpactSoundAtRef.current = elapsed;
          labSound.playLiquidPlunge?.(Math.min(1, 0.3 + newlyArrivedLiquid.length * 0.15));
        }
      }
      deliver(arrived.length / solidChunkCount, contacts);
      const lastImpact = Math.max(...plan.flights.map((initial, i) => {
        const flight = solidFlights.current.get(i) ?? initial;
        return flight.releaseAt + flight.flightTime;
      }));
      const retractStart = Math.max(1.4, lastImpact + .1);
      const startY = plan.flights[0].start[1];
      if (payloadRef.current) payloadRef.current.visible = releaseCount < solidChunkCount;
      if (payloadMeshRef.current) {
        for (let i = 0; i < solidChunkCount; i++) {
          const release = plan.flights[i].start;
          _scratchPos.set(release[0] - targetX - .2, release[1] - startY + .06, release[2] - targetZ);
          _scratchQuat.fromArray(plan.flights[i].rotation);
          _scratchScale.setScalar(elapsed < plan.flights[i].releaseAt ? plan.scale : 0);
          _scratchMat4.compose(_scratchPos, _scratchQuat, _scratchScale);
          payloadMeshRef.current.setMatrixAt(i, _scratchMat4);
        }
        payloadMeshRef.current.instanceMatrix.needsUpdate = true;
      }
      if (elapsed < .25) {
        const t = THREE.MathUtils.smoothstep(elapsed / .25, 0, 1);
        groupRef.current.position.set(THREE.MathUtils.lerp(targetX + 1.8, targetX + .2, t),
          THREE.MathUtils.lerp(startY + 1.4, startY - .06, t), targetZ);
        groupRef.current.rotation.z = THREE.MathUtils.lerp(-0.18, 0, t);
      } else if (elapsed < retractStart) {
        const tipProgress = THREE.MathUtils.smoothstep((elapsed - 0.25) / Math.max(0.25, lastImpact - 0.25), 0, 1);
        groupRef.current.position.set(targetX + .2, startY - .06, targetZ);
        groupRef.current.rotation.z = Math.sin(tipProgress * Math.PI) * 0.16;
        if (!soundPlayedRef.current && releaseCount > 0) {
          soundPlayedRef.current = true;
          if (['POWDER', 'FILINGS'].includes(morphology)) labSound.playPowder?.(); else labSound.playTap?.();
        }
      } else if (elapsed < retractStart + .3) {
        const t = THREE.MathUtils.smoothstep((elapsed - retractStart) / .3, 0, 1);
        groupRef.current.position.set(THREE.MathUtils.lerp(targetX + .2, targetX + 2, t),
          THREE.MathUtils.lerp(startY - .06, startY + 1.8, t), targetZ);
        groupRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.14, t);
      } else complete();
      let splash: SolidStockFlight | undefined;
      if (solidInstancedRef.current) {
        let airborne = 0;
        for (let i = 0; i < solidChunkCount; i++) {
          const flight = solidFlights.current.get(i), age = flight ? elapsed - flight.releaseAt : -1;
          const falling = !!flight && age >= 0 && age < flight.flightTime;
          if (flight && flight.contactKind === 'liquid' && age >= flight.flightTime && age < flight.flightTime + .15) splash = flight;
          _scratchPos.fromArray(falling ? solidStockFlightPosition(flight!, age) : [0, -9999, 0]);
          _scratchQuat.fromArray(flight?.rotation ?? [0, 0, 0, 1]);
          _scratchScale.setScalar(falling ? plan.scale : 0);
          _scratchMat4.compose(_scratchPos, _scratchQuat, _scratchScale);
          solidInstancedRef.current.setMatrixAt(i, _scratchMat4);
          if (falling) airborne++;
        }
        solidInstancedRef.current.visible = airborne > 0;
        solidInstancedRef.current.instanceMatrix.needsUpdate = true;
      }
      if (rippleRef.current) {
        rippleRef.current.visible = !!splash;
        if (splash) {
          rippleRef.current.position.set(splash.contact[0], splash.liquidSurfaceY! + .012, splash.contact[2]);
          const pulse = mouthRadius * (.18 + (Math.sin(time * 24) * .5 + .5) * .18);
          rippleRef.current.scale.set(pulse, pulse, 1);
          (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = .36;
        }
      }
      return;
    }

    // ============================================================
    // 2. INDICATOR DROPPER / PIPETTE DISPENSING
    // ============================================================
    if (isDropper) {
      if (!groupRef.current) return;

      if (!liquidTargetRef.current) liquidTargetRef.current = stockLiquidTarget(receiver);
      const target = liquidTargetRef.current;
      if (!target) { onComplete(); return; }
      if (!dropFlightRef.current) dropFlightRef.current = verticalDropFlight(target.outlet, target.contact[1]);
      const flight = dropFlightRef.current;
      const schedule = dropSchedule(amount, flight.start[1] - flight.target[1], flight.gravity);
      const landedFraction = landedScheduledDropFraction(elapsed, amount, schedule);
      deliver(landedFraction);
      const exitStart = schedule.lastImpact + 0.25;
      const hoverY = flight.start[1] - STOCK_DROPPER_TIP_LOCAL_Y;
      if (elapsed < 0.6) {
        const t = THREE.MathUtils.smoothstep(elapsed / 0.6, 0, 1);
        groupRef.current.position.set(flight.start[0], THREE.MathUtils.lerp(target.mouth[1] + 3, hoverY, t), flight.start[2]);
        if (dropRef.current) dropRef.current.visible = false;
        if (pendantRef.current) pendantRef.current.visible = false;
        if (bulbRef.current) bulbRef.current.scale.set(1, 1, 1);
      } else if (elapsed < exitStart) {
        groupRef.current.position.set(flight.start[0], hoverY, flight.start[2]);
        const index = Math.min(schedule.count - 1, Math.max(0, Math.floor((elapsed - schedule.releaseStart) / schedule.period)));
        const fallTime = elapsed - schedule.releaseStart - index * schedule.period;
        const falling = fallTime >= 0 && fallTime < schedule.flightTime;
        const sinceImpact = fallTime - schedule.flightTime;
        if (index !== lastDropIndexRef.current && falling) {
          lastDropIndexRef.current = index; labSound.playDrop();
        }
        // Emit crisp droplet splash & GPU surface ripple on each droplet impact
        if (sinceImpact >= 0 && index !== lastDropImpactIndexRef.current) {
          lastDropImpactIndexRef.current = index;
          if (target.contactKind === 'liquid' && (receiver.volume_ml ?? 0) > 0) {
            const impactColor = resolveContactPlumeColor(chemical, receiver, color) || color;
            vfxBus.emit('pour:impact', {
              targetId,
              position: [flight.target[0], flight.target[1], flight.target[2]],
              color: impactColor,
              volume_ml: Math.max(0.05, liquidDropAmount(amount, index) * 4),
            });
            vfxBus.emit('surface:ripple', {
              vesselId: targetId,
              worldPoint: [flight.target[0], flight.target[1], flight.target[2]],
              intensity: 0.42,
            });
          }
        }
        // Rubber bulb squeeze & pendant drop formation right before detachment
        if (bulbRef.current) {
          const squeezeCycle = fallTime < 0 ? Math.max(0, 1 + fallTime / 0.16) : Math.max(0, 1 - fallTime / 0.18);
          const sq = squeezeCycle * 0.16;
          bulbRef.current.scale.set(1 - sq, 1 + sq * 0.45, 1 - sq);
        }
        if (pendantRef.current) {
          const forming = fallTime < 0 && fallTime > -0.18 && index < schedule.count;
          pendantRef.current.visible = forming;
          if (forming) {
            const grow = THREE.MathUtils.smoothstep(1 + fallTime / 0.18, 0, 1);
            const dropR = volumeDropRadius_scene(liquidDropAmount(amount, index));
            pendantRef.current.scale.set(dropR * (0.4 + 0.55 * grow), dropR * (0.5 + 0.75 * grow), dropR * (0.4 + 0.55 * grow));
          }
        }
        if (pipetteLiquidRef.current) {
          const remainingFrac = Math.max(0.18, 1 - (index + (falling ? 0.5 : 0)) / Math.max(1, schedule.count) * 0.72);
          pipetteLiquidRef.current.scale.set(1, remainingFrac, 1);
          pipetteLiquidRef.current.position.y = -0.2 - (1 - remainingFrac) * 0.42;
        }
        if (dropRef.current) {
          dropRef.current.visible = falling;
          dropRef.current.position.set(...dropFlightPosition(flight, fallTime));
          const stretch = 1 + Math.min(0.7, Math.max(0, fallTime));
          const radius = volumeDropRadius_scene(liquidDropAmount(amount, index));
          dropRef.current.scale.set(radius / Math.sqrt(stretch), radius * stretch, radius / Math.sqrt(stretch));
        }
        if (rippleRef.current) {
          rippleRef.current.visible = target.contactKind === 'liquid' && sinceImpact >= 0 && sinceImpact < 0.28 && (receiver.volume_ml ?? 0) > 0;
          rippleRef.current.position.set(flight.target[0], flight.target[1] + 0.012, flight.target[2]);
          const f = Math.max(0, Math.min(1, sinceImpact / 0.28));
          rippleRef.current.scale.setScalar(0.05 + mouthRadius * f * 0.42);
          (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.34;
        }
      } else if (elapsed < exitStart + 0.6) {
        const t = THREE.MathUtils.smoothstep((elapsed - exitStart) / 0.6, 0, 1);
        groupRef.current.position.set(flight.start[0], THREE.MathUtils.lerp(hoverY, target.mouth[1] + 3.2, t), flight.start[2]);
        if (dropRef.current) dropRef.current.visible = false;
        if (pendantRef.current) pendantRef.current.visible = false;
        if (rippleRef.current) rippleRef.current.visible = false;
        if (bulbRef.current) bulbRef.current.scale.set(1, 1, 1);
      } else complete();
      return;
    }

    // ============================================================
    // 3. CHEMICAL REAGENT BOTTLE (Laminar Stream & Surface Ripple)
    // ============================================================
    if (!groupRef.current) return;

    if (!liquidTargetRef.current) liquidTargetRef.current = stockLiquidTarget(receiver, STOCK_BOTTLE_CLEARANCE);
    const target = liquidTargetRef.current;
    if (!target) { onComplete(); return; }
    const fractionAtSurface = stockTargetArrivedFraction(elapsed, target);
    // Smoothly pace contact commits (~22 increments across the 1.36s pour) so volume rises fluidly
    // without saturating Zustand/React every single 60Hz frame. First impact & final 1.0 always fire immediately!
    if (
      fractionAtSurface >= 1 ||
      (lastContactFraction.current === 0 && fractionAtSurface > 0) ||
      fractionAtSurface - lastContactFraction.current >= 0.045
    ) {
      deliver(fractionAtSurface);
    }
    const finishTime = Math.max(2.95, stockTargetLiquidPacket(STOCK_RELEASE_END_S, target).impactTime + 0.1);
    // Render only packets that have actually left the lip and have not landed.
    // The front advances toward the liquid; the final tail falls after righting.
    const youngest = Math.min(elapsed, STOCK_RELEASE_END_S);
    const oldest = STOCK_RELEASE_START_S + fractionAtSurface * (STOCK_RELEASE_END_S - STOCK_RELEASE_START_S);
    const visibleStream = youngest > oldest && elapsed > STOCK_RELEASE_START_S && fractionAtSurface < 1;
    if (streamRef.current) {
      streamRef.current.visible = visibleStream;
      streamRef.current.position.set(0, 0, 0); streamRef.current.rotation.set(0, 0, 0); streamRef.current.scale.setScalar(1);
      if (visibleStream) {
        const vertices = stockStreamGeometry.attributes.position;
        const normals = stockStreamGeometry.attributes.normal;
        for (let ring = 0; ring <= 24; ring++) {
          const release = youngest + (oldest - youngest) * ring / 24;
          const packet = stockTargetLiquidPacket(release, target);
          const age = Math.max(0, Math.min(packet.flightTime, elapsed - release));
          const [x, , z] = packet.start;
          const y = packet.start[1] + packet.vy * age - 0.5 * SCENE_GRAVITY * age * age;
          const speedRatio = Math.abs(packet.vy - SCENE_GRAVITY * age) / Math.abs(packet.vy);
          const baseR = Math.min(target.apertureRadius * 0.2,
            Math.max(0.006, Math.min(0.06, 0.03 * Math.sqrt(amount / 20)) / Math.sqrt(speedRatio)));
          // Subtle symmetric Rayleigh-Plateau surface-tension shimmer (preserves exact ring centerline!)
          const shimmer = 1 + 0.055 * Math.sin(ring * 0.95 - elapsed * 24.0);
          const radius = baseR * shimmer;
          for (let side = 0; side <= 12; side++) {
            const angle = side / 12 * Math.PI * 2;
            const c = Math.cos(angle), s = Math.sin(angle);
            const idx = ring * 13 + side;
            vertices.setXYZ(idx, x + c * radius, y, z + s * radius);
            if (normals) normals.setXYZ(idx, c, 0, s);
          }
        }
        vertices.needsUpdate = true;
        if (normals) normals.needsUpdate = true;
      }
    }
    // Smoothly drain liquid column inside reagent bottle while pouring
    if (bottleLiquidRef.current) {
      const pouredOut = THREE.MathUtils.clamp((elapsed - STOCK_RELEASE_START_S) / (STOCK_RELEASE_END_S - STOCK_RELEASE_START_S), 0, 1);
      const levelFrac = Math.max(0.28, 1 - pouredOut * 0.45);
      bottleLiquidRef.current.scale.set(1, levelFrac, 1);
      bottleLiquidRef.current.position.y = -0.08 - (1 - levelFrac) * 0.42;
    }
    // Emit live splash droplets & GPU surface ripples while the stream strikes liquid
    const isHittingLiquid = target.contactKind === 'liquid' && fractionAtSurface > 0 && fractionAtSurface < 1 && (receiver.volume_ml ?? 0) > 0;
    if (isHittingLiquid && elapsed - lastStreamPulseAtRef.current >= 0.11) {
      lastStreamPulseAtRef.current = elapsed;
      const impactColor = resolveContactPlumeColor(chemical, receiver, color) || color;
      vfxBus.emit('pour:impact', {
        targetId,
        position: [target.contact[0], target.contact[1], target.contact[2]],
        color: impactColor,
        volume_ml: Math.min(4, Math.max(0.35, amount * 0.08)),
        flowRate: amount / (STOCK_RELEASE_END_S - STOCK_RELEASE_START_S),
      });
      vfxBus.emit('surface:ripple', {
        vesselId: targetId,
        worldPoint: [target.contact[0], target.contact[1], target.contact[2]],
        intensity: Math.min(0.68, 0.32 + Math.sqrt(amount / 20) * 0.22),
      });
    }
    if (rippleRef.current) {
      rippleRef.current.visible = isHittingLiquid;
      rippleRef.current.position.set(target.contact[0], target.contact[1] + 0.012, target.contact[2]);
      rippleRef.current.scale.setScalar(mouthRadius * (0.24 + Math.sin(time * 16) * 0.035));
    }

    const pose = stockBottleDosePose(elapsed, target, finishTime);
    groupRef.current.position.set(...pose.position); groupRef.current.rotation.z = pose.angle;
    if (visibleStream && !soundPlayedRef.current) { soundPlayedRef.current = true; labSound.playPour(1.4); }
    if (elapsed >= finishTime) complete();
  });

  // Solid spatula mode
  if (type === 'solid') {
    return (
      <group name="solid-dose-animation">
        <group ref={groupRef}>
          {/* Laboratory Spatula Handle & Blade */}
          <mesh position={[0.4, 0.2, 0]} rotation={[0, 0, -Math.PI / 6]} geometry={SPATULA_BLADE_GEO} material={SPATULA_BLADE_MAT} castShadow dispose={null} />
          {/* Blade scoop with solid reagent resting on it matching authentic morphology */}
          <group ref={payloadRef}>
          <instancedMesh name="solid-dose-payload" ref={payloadMeshRef} args={[solidGeometry!, undefined, solidChunkCount]}>
            <meshStandardMaterial color={solidMaterial.color} roughness={solidMaterial.roughness} metalness={solidMaterial.metalness} />
          </instancedMesh>
          </group>
        </group>

        {/* Dynamic Falling Solid Particles (InstancedMesh, matches morphology) */}
        <instancedMesh
          name="solid-dose-airborne"
          ref={solidInstancedRef}
          args={[undefined, undefined, solidChunkCount]}
          renderOrder={5}
          visible={false}
        >
          <primitive object={solidGeometry!} attach="geometry" />
          <meshStandardMaterial color={solidMaterial.color} roughness={solidMaterial.roughness} metalness={solidMaterial.metalness} />
        </instancedMesh>

        {/* Soft Meniscus Contact Glow on Impact (zero z-fighting against GPU surface waves) */}
        <mesh ref={rippleRef} geometry={RIPPLE_SMALL_GEO} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4} dispose={null}>
          <meshBasicMaterial map={softGlowTexture ?? undefined} color="#ffffff" transparent opacity={0.34} side={THREE.DoubleSide} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      </group>
    );
  }

  // Dropper / Pipette mode
  if (isDropper) {
    return (
      <group name="stock-dropper-dose">
        <group ref={groupRef} name="stock-dropper-tool">
          {/* Squeezable Rubber Bulb */}
          <mesh ref={bulbRef} position={[0, 1.0, 0]} material={DROPPER_BULB_MAT} castShadow>
            <primitive object={DROPPER_BULB_GEO} attach="geometry" dispose={null} />
          </mesh>
          {/* Glass Pipette Tube */}
          <mesh material={reagentBottleGlass} position={[0, 0.1, 0]}>
            <primitive object={DROPPER_TUBE_GEO} attach="geometry" dispose={null} />
          </mesh>
          {/* Tapered Capillary Tip */}
          <mesh name="stock-dropper-outlet" material={reagentBottleGlass} position={[0, STOCK_DROPPER_TIP_LOCAL_Y + 0.125, 0]}>
            <primitive object={DROPPER_TIP_GEO} attach="geometry" dispose={null} />
          </mesh>
          {/* Pendant Meniscus Droplet forming at tip right before release */}
          <mesh ref={pendantRef} position={[0, STOCK_DROPPER_TIP_LOCAL_Y - 0.015, 0]} visible={false}>
            <primitive object={UNIT_SPHERE_12_GEO} attach="geometry" dispose={null} />
            <meshPhysicalMaterial color={color} transparent opacity={Math.max(0.45, liquidOpacity(color, 0, true))} roughness={0.05} clearcoat={1.0} depthWrite={false} />
          </mesh>
          {/* Chemical Indicator inside Pipette Column */}
          <mesh ref={pipetteLiquidRef} position={[0, -0.2, 0]}>
            <primitive object={DROPPER_LIQUID_GEO} attach="geometry" dispose={null} />
            <meshStandardMaterial color={color} transparent opacity={liquidOpacity(color, 0)} roughness={0.12} depthWrite={false} />
          </mesh>
        </group>

        {/* Falling Indicator Drop (World space) */}
        <mesh name="stock-dropper-drop" ref={dropRef} visible={false}>
          <primitive object={UNIT_SPHERE_14_GEO} attach="geometry" dispose={null} />
          <meshPhysicalMaterial color={color} transparent opacity={Math.max(0.45, liquidOpacity(color, 0, true))} roughness={0.05} clearcoat={1.0} depthWrite={false} />
        </mesh>

        {/* Soft Radial Impact Highlight on Liquid Surface */}
        <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4}>
          <primitive object={RIPPLE_LARGE_GEO} attach="geometry" dispose={null} />
          <meshBasicMaterial map={softGlowTexture ?? undefined} color={color} transparent opacity={0.32} depthWrite={false} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      </group>
    );
  }

  // Liquid reagent bottle mode
  const bottleGlassMat = isAmber ? amberBottleGlass : reagentBottleGlass;
  return (
    <group>
      {/* Reagent Bottle Assembly */}
      <group ref={groupRef} name="stock-bottle-tool">
        {/* Glass Bottle Body */}
        <mesh material={bottleGlassMat} castShadow>
          <primitive object={BOTTLE_BODY_GEO} attach="geometry" dispose={null} />
        </mesh>
        {/* Bottle Neck */}
        <mesh material={bottleGlassMat} position={[0, 0.72, 0]}>
          <primitive object={BOTTLE_NECK_GEO} attach="geometry" dispose={null} />
        </mesh>
        {/* Spout Rim */}
        <mesh name="stock-bottle-outlet" material={bottleGlassMat} position={[0, STOCK_BOTTLE_OUTLET_LOCAL_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <primitive object={BOTTLE_RIM_GEO} attach="geometry" dispose={null} />
        </mesh>
        {/* Chemical Liquid Inside Reagent Bottle (smoothly drains during pour) */}
        <mesh ref={bottleLiquidRef} position={[0, -0.08, 0]}>
          <primitive object={BOTTLE_LIQUID_GEO} attach="geometry" dispose={null} />
          <meshStandardMaterial color={color} transparent opacity={liquidOpacity(color, 0)} roughness={0.1} depthWrite={false} />
        </mesh>
        {/* Curved Authentic Chemical Label with Formula & GHS Diamond */}
        <mesh position={[0, -0.04, 0]} rotation={[0, -Math.PI * 0.42, 0]}>
          <primitive object={BOTTLE_LABEL_GEO} attach="geometry" dispose={null} />
          {labelTexture ? (
            <meshStandardMaterial map={labelTexture} roughness={0.45} metalness={0.02} side={THREE.DoubleSide} />
          ) : (
            <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
          )}
        </mesh>
      </group>

      {/* World-space Laminar Flow Stream (Glossy Refractive Stream with Subtle Surface Shimmer) */}
      <mesh ref={streamRef} geometry={stockStreamGeometry} frustumCulled={false} visible={false} dispose={null}>
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={Math.max(0.32, liquidOpacity(color, 0, true))}
          roughness={0.04}
          metalness={0.02}
          clearcoat={1.0}
          clearcoatRoughness={0.03}
          specularIntensity={1.0}
          depthWrite={false}
        />
      </mesh>

      {/* Soft Meniscus Entry Highlight on Recipient Liquid Surface */}
      <mesh ref={rippleRef} geometry={RIPPLE_LARGE_GEO} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4} dispose={null}>
        <meshBasicMaterial map={softGlowTexture ?? undefined} color={color} transparent opacity={0.32} depthWrite={false} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
});

/**
 * INTER-VESSEL POURING ANIMATION (Pouring from Vessel A directly into Vessel B)
 */
export const VesselPourAnimation = React.memo(function VesselPourAnimation({
  fromId,
  toId,
  onComplete
}: {
  fromId: string;
  toId: string;
  onComplete: () => void;
}) {
  const fromVessel = useAppStore(state => state.vessels[fromId]);
  const toVessel = useAppStore(state => state.vessels[toId]);

  const groupRef = useRef<THREE.Group>(null);
  const streamRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const liquidMeshRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);
  const lastPulseRef = useRef(-Infinity);
  const vesselStreamGeometry = useMemo(() => new THREE.CylinderGeometry(0.03, 0.02, 1, 12, 20, true), []);
  useEffect(() => () => vesselStreamGeometry.dispose(), [vesselStreamGeometry]);
  const vesselSoftGlow = useMemo(() => (typeof document !== 'undefined' ? getSoftParticleTexture(128) : null), []);

  const effectiveTier = useQualityStore(state => state.effectiveTier);
  const glassMats = useMemo(() => getGlassMaterials(effectiveTier), [effectiveTier]);

  const fromType = fromVessel?.type || 'beaker';
  const toType = toVessel?.type || 'beaker';
  const validFromType = (fromType === 'burette' ? 'cylinder' : fromType) as 'beaker' | 'flask' | 'test_tube' | 'cylinder';
  const latheGeom = useMemo(() => createVesselLatheGeometry(validFromType, 32), [validFromType]);

  const toProfile = getWorldVesselProfile(toType, toVessel?.capacity_ml);
  const fromProfile = getWorldVesselProfile(fromType, fromVessel?.capacity_ml);
  const toMetrics = { offset: toProfile.lipLocal[1], radius: toProfile.mouthR };
  const fromMetrics = { offset: fromProfile.lipLocal[1], radius: fromProfile.mouthR };

  if (!fromVessel || !toVessel) return null;

  const targetX = toVessel.position[0];
  const targetY = toVessel.position[1];
  const targetZ = toVessel.position[2];
  const liquidColor = fromVessel.liquidColor || '#38bdf8';

  const toMouthY = targetY + toMetrics.offset;
  const toMouthRadius = toMetrics.radius;

  useFrame((_, delta) => {
    if (completedRef.current || !groupRef.current) return;
    const live = useAppStore.getState();
    if (live.isSimulationPaused) return;
    elapsedRef.current += simulationFrameDt(delta, live);
    const elapsed = elapsedRef.current;

    // Target liquid surface elevation
    const liveTo = live.vessels[toId] ?? toVessel;
    const toLiquidSurfaceY = targetY + vesselWorldLiquidSurfaceY(liveTo);

    // Initial position on table
    const startX = fromVessel.position[0];
    const startY = fromVessel.position[1];
    const startZ = fromVessel.position[2];

    // Pour hover coordinates (resting spout lip over recipient mouth rim)
    const pourX = targetX - toMouthRadius * 0.7 - fromMetrics.radius * 0.5;
    const pourY = toMouthY + 0.45;

    if (elapsed < 0.65) {
      // Step 1: Smoothly lift source vessel from workbench to recipient rim
      const t = THREE.MathUtils.smoothstep(elapsed / 0.65, 0, 1);
      const liftArc = Math.sin(t * Math.PI) * 0.18;
      groupRef.current.position.set(
        THREE.MathUtils.lerp(startX, pourX, t),
        THREE.MathUtils.lerp(startY, pourY, t) + liftArc,
        THREE.MathUtils.lerp(startZ, targetZ, t)
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.15, t);
      if (streamRef.current) streamRef.current.visible = false;
      if (rippleRef.current) rippleRef.current.visible = false;
    } else if (elapsed < 2.25) {
      // Step 2: Pouring Phase (smooth tilt + gravity-curved parabolic tapered laminar stream)
      const t = (elapsed - 0.65) / 1.60;
      const pourAngle = THREE.MathUtils.smoothstep(Math.min(1, t * 1.75), 0, 1) * 1.25; // ~72° tilt
      groupRef.current.position.set(pourX, pourY, targetZ);
      groupRef.current.rotation.z = -pourAngle;

      const isStreaming = t > 0.08 && t < 0.94;
      const lipX = targetX - toMouthRadius * 0.35;
      const lipY = toMouthY + 0.22;

      if (streamRef.current) {
        if (isStreaming) {
          streamRef.current.visible = true;
          streamRef.current.position.set(0, 0, 0);
          streamRef.current.rotation.set(0, 0, 0);
          streamRef.current.scale.setScalar(1);
          const fallDist = Math.max(0.08, lipY - toLiquidSurfaceY);
          const flightT = Math.sqrt((2 * fallDist) / SCENE_GRAVITY);
          const vx = (targetX - lipX) / Math.max(0.04, flightT);
          const verts = vesselStreamGeometry.attributes.position;
          const norms = vesselStreamGeometry.attributes.normal;
          const taperFade = Math.sin(THREE.MathUtils.clamp((t - 0.08) / 0.86, 0, 1) * Math.PI);
          const baseRadius = 0.022 + 0.022 * Math.pow(taperFade, 0.45);
          for (let ring = 0; ring <= 20; ring++) {
            const u = ring / 20;
            const tau = u * flightT;
            const px = lipX + vx * tau;
            const py = lipY - 0.5 * SCENE_GRAVITY * tau * tau;
            const speedScale = 1 / Math.sqrt(1 + u * 2.2);
            const shimmer = 1 + 0.06 * Math.sin(ring * 1.05 - elapsed * 26);
            const r = Math.max(0.008, baseRadius * speedScale * shimmer);
            for (let side = 0; side <= 12; side++) {
              const ang = (side / 12) * Math.PI * 2;
              const c = Math.cos(ang), s = Math.sin(ang);
              const idx = ring * 13 + side;
              verts.setXYZ(idx, px + c * r, py, targetZ + s * r);
              if (norms) norms.setXYZ(idx, c, 0, s);
            }
          }
          verts.needsUpdate = true;
          if (norms) norms.needsUpdate = true;
        } else {
          streamRef.current.visible = false;
        }
      }

      if (isStreaming && elapsed - lastPulseRef.current >= 0.11) {
        lastPulseRef.current = elapsed;
        vfxBus.emit('pour:impact', {
          sourceId: fromId,
          targetId: toId,
          position: [targetX, toLiquidSurfaceY, targetZ],
          color: liquidColor,
          volume_ml: Math.min(3.5, Math.max(0.4, (fromVessel.volume_ml ?? 20) * 0.08)),
        });
        vfxBus.emit('surface:ripple', {
          vesselId: toId,
          worldPoint: [targetX, toLiquidSurfaceY, targetZ],
          intensity: 0.55,
        });
      }

      if (rippleRef.current) {
        if (isStreaming) {
          rippleRef.current.visible = true;
          rippleRef.current.position.set(targetX, toLiquidSurfaceY + 0.012, targetZ);
          const rippleRadius = toMouthRadius * (0.28 + Math.sin(elapsed * 16) * 0.05);
          rippleRef.current.scale.set(rippleRadius, rippleRadius, 1);
        } else {
          rippleRef.current.visible = false;
        }
      }

      // Visually drain liquid height vertically inside pouring container
      if (liquidMeshRef.current) {
        const drainH = Math.max(0.04, (1 - t) * 0.95);
        liquidMeshRef.current.scale.set(1, drainH, 1);
        liquidMeshRef.current.position.y = -0.3 - (1 - drainH) * 0.38;
      }
    } else if (elapsed < 2.85) {
      // Step 3: Un-tilt and settle gracefully onto workbench adjacent to recipient
      const t = THREE.MathUtils.smoothstep((elapsed - 2.25) / 0.6, 0, 1);
      const settleX = targetX - toMouthRadius - fromMetrics.radius - 0.5;
      groupRef.current.position.set(
        THREE.MathUtils.lerp(pourX, settleX, t),
        THREE.MathUtils.lerp(pourY, startY, t),
        targetZ
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(-1.25, 0, t);
      if (streamRef.current) streamRef.current.visible = false;
      if (rippleRef.current) rippleRef.current.visible = false;
    } else {
      // Step 4: Pouring is complete -> fire reaction & volume transfer exactly once
      completedRef.current = true;
      onComplete();
    }
  });

  return (
    <group>
      {/* Animated Pouring Source Vessel with Authentic Lathe Geometry */}
      <group ref={groupRef} position={fromVessel.position}>
        <VesselBodyScale vessel={fromVessel}>
        {/* Inner and Outer Glassware Shells */}
        <mesh geometry={latheGeom.inner} material={glassMats.back} renderOrder={1} />
        <mesh geometry={latheGeom.outer} material={glassMats.front} renderOrder={6} castShadow receiveShadow />

        {/* Draining Liquid inside Source Vessel */}
        <mesh ref={liquidMeshRef} position={[0, -0.3, 0]} renderOrder={3}>
          <cylinderGeometry args={[fromMetrics.radius / vesselBodyTransform(fromVessel).scale * 0.88, fromMetrics.radius / vesselBodyTransform(fromVessel).scale * 0.88, 0.8, 20]} />
          <meshStandardMaterial
            color={liquidColor}
            transparent
            opacity={liquidOpacity(liquidColor, fromVessel.turbidity ?? 0)}
            roughness={0.12}
            depthWrite={false}
          />
        </mesh>
        </VesselBodyScale>
      </group>

      {/* World-space Parabolic Laminar Liquid Stream */}
      <mesh ref={streamRef} geometry={vesselStreamGeometry} frustumCulled={false} visible={false} dispose={null}>
        <meshPhysicalMaterial
          color={liquidColor}
          transparent
          opacity={Math.max(0.32, liquidOpacity(liquidColor, fromVessel.turbidity ?? 0, true))}
          roughness={0.04}
          metalness={0.02}
          clearcoat={1.0}
          clearcoatRoughness={0.03}
          depthWrite={false}
        />
      </mesh>

      {/* Soft Meniscus Entry Highlight on Recipient Surface */}
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4}>
        <circleGeometry args={[0.95, 32]} />
        <meshBasicMaterial map={vesselSoftGlow ?? undefined} color={liquidColor} transparent opacity={0.32} depthWrite={false} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
});
