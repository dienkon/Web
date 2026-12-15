import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore, getChemical } from '../../store/useAppStore';
import { simulationFrameDt } from '../../core/clock';
import { getWorldVesselProfile } from '../../pour/physics/profiles';
import { vesselWorldLiquidSurfaceY } from '../../science/vesselGeometry';
import { vesselLocalToWorld } from '../../science/vesselScale';
import { vesselInterior } from '../../science/vesselDimensions';
import { getGasCylinderMeta, getGasDeliveryMode } from '../../science/gasDensity';
import { getSoftParticleTexture } from '../../vfx/textures';
import { vfxBus } from '../../vfx/bus';
import { labSound } from '../../utils/audio';

// Shared static geometries & materials so mounting GasDeliveryAnimation creates ZERO GPU buffers
const CYL_BODY_GEO = new THREE.CylinderGeometry(0.32, 0.32, 1.45, 24);
const CYL_DOME_GEO = new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const CYL_COLLAR_GEO = new THREE.CylinderGeometry(0.11, 0.14, 0.18, 16);
const CYL_VALVE_GEO = new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12);
const CYL_WHEEL_GEO = new THREE.TorusGeometry(0.12, 0.024, 8, 20);
const CYL_GAUGE_GEO = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 18);
const CYL_BASE_GEO = new THREE.CylinderGeometry(0.35, 0.36, 0.12, 24);
const HOSE_SEG_GEO = new THREE.CylinderGeometry(1, 1, 1, 10);
const TUBE_SEG_GEO = new THREE.CylinderGeometry(0.026, 0.026, 1, 12);
const BUBBLE_GEO = new THREE.SphereGeometry(1, 10, 8);
const PLUME_GEO = new THREE.PlaneGeometry(1, 1);
const LIGHT_HOOD_GEO = new THREE.CylinderGeometry(0.36, 0.44, 0.12, 24, 1, true);

const BRASS_MAT = new THREE.MeshStandardMaterial({ color: '#d4a138', metalness: 0.86, roughness: 0.24 });
const STEEL_DARK_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.35 });
const GAUGE_FACE_MAT = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
const HOSE_MAT = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55, metalness: 0.08 });
const GLASS_TUBE_MAT = new THREE.MeshPhysicalMaterial({
  color: '#e0f2fe',
  transparent: true,
  opacity: 0.46,
  roughness: 0.06,
  clearcoat: 0.9,
  depthWrite: false,
});

const HOSE_SEGMENTS = 24;
const PARTICLE_COUNT = 36;

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function createCylinderLabelTexture(formula: string, densityText: string, accent: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 256, 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 124);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formula.replace(/\s*\(g\)/i, ''), 128, 66);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px monospace';
  ctx.fillText(densityText, 128, 104);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 3D Pressurized Gas Cylinder + Curved Hose + Density-Aware Glass Delivery Tube.
 *
 * Physics-accurate behavior:
 *  - Vessel has liquid (>1 mL): submerged bubbling tube down into the solution
 *  - Dry vessel + Heavy gas (M >= 29 g/mol, e.g. CO2, Cl2, SO2, NO2, O2, HCl, H2S):
 *      deep vertical tube reaching near the vessel floor; dense gas sinks and fills upward
 *  - Dry vessel + Light gas (M < 29 g/mol, e.g. H2, NH3, CH4, C2H2, C2H4):
 *      upturned J-shaped glass tube near upper opening + lightweight baffle; buoyant gas rises upward
 */
export const GasDeliveryAnimation = React.memo(function GasDeliveryAnimation({
  doseId,
  chemical,
  targetId,
  amount = 50,
  onComplete,
}: {
  doseId: number;
  chemical: string;
  targetId: string;
  amount?: number;
  onComplete: () => void;
}) {
  const chem = getChemical(chemical);
  const targetPos = useAppStore(state => state.vessels[targetId]?.position ?? [0, -0.135, 0]);
  const targetType = useAppStore(state => state.vessels[targetId]?.type ?? 'beaker');
  const targetCapacity = useAppStore(state => state.vessels[targetId]?.capacity_ml ?? 100);
  const initialLiquidVol = useAppStore(state => state.vessels[targetId]?.volume_ml ?? 0);

  const meta = useMemo(
    () => getGasCylinderMeta(chemical, chem.molarMass || 32, initialLiquidVol),
    [chemical, chem.molarMass, initialLiquidVol],
  );
  const mode = useMemo(
    () => getGasDeliveryMode(chem.molarMass || 32, initialLiquidVol),
    [chem.molarMass, initialLiquidVol],
  );

  const cylinderMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: meta.cylinderColor, metalness: 0.45, roughness: 0.32 }),
    [meta.cylinderColor],
  );
  const collarMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: meta.collarColor, metalness: 0.35, roughness: 0.36 }),
    [meta.collarColor],
  );
  const labelTex = useMemo(
    () => createCylinderLabelTexture(chemical, `d/kk = ${meta.relativeDensity.toFixed(2)}`, meta.collarColor),
    [chemical, meta.relativeDensity, meta.collarColor],
  );
  const softTex = useMemo(() => (typeof document !== 'undefined' ? getSoftParticleTexture(128) : null), []);

  useEffect(() => () => {
    cylinderMat.dispose();
    collarMat.dispose();
    labelTex?.dispose();
  }, [cylinderMat, collarMat, labelTex]);

  const cylinderGroupRef = useRef<THREE.Group>(null);
  const valveWheelRef = useRef<THREE.Mesh>(null);
  const hoseMeshRef = useRef<THREE.InstancedMesh>(null);
  const tubeGroupRef = useRef<THREE.Group>(null);
  const tubeStemRef = useRef<THREE.Mesh>(null);
  const bubbleMeshRef = useRef<THREE.InstancedMesh>(null);
  const plumeMeshRef = useRef<THREE.InstancedMesh>(null);

  const elapsedRef = useRef(0);
  const lastFractionRef = useRef(0);
  const completingRef = useRef(false);
  const soundPlayedRef = useRef(false);
  const deliveryChainRef = useRef<Promise<void>>(Promise.resolve());

  const hosePoints = useMemo(() => [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ], []);
  const hoseCurve = useMemo(() => new THREE.CatmullRomCurve3(hosePoints), [hosePoints]);

  // Cylinder sits cleanly beside the receiving vessel inside the focused camera view
  const cylX = targetPos[0] + (targetPos[0] > 1.2 ? -1.48 : 1.48);
  const cylBaseY = -1.16;
  const cylZ = targetPos[2] + 0.15;

  const commitFraction = (fraction: number) => {
    const clamped = Math.max(0, Math.min(1, fraction));
    if (clamped <= lastFractionRef.current + 1e-4) return;
    lastFractionRef.current = clamped;
    deliveryChainRef.current = deliveryChainRef.current.then(() =>
      useAppStore.getState().advancePourContact(doseId, clamped),
    );
  };

  useFrame((state, delta) => {
    if (completingRef.current) return;
    const live = useAppStore.getState();
    const receiver = live.vessels[targetId];
    if (!receiver || receiver.isShattered || receiver.isSealed) {
      completingRef.current = true;
      onComplete();
      return;
    }
    if (live.isSimulationPaused) return;

    const dt = simulationFrameDt(delta, live);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    // Timing phases:
    // 0.00..0.55s: Cylinder enters & glass delivery tube lowers into position
    // 0.55..2.35s: Valve opens, continuous gas flow (bubbling / heavy pooling / light buoyant plume)
    // 2.35..2.95s: Valve closes, delivery tube retracts smoothly
    const ENTER_END = 0.55;
    const FLOW_END = 2.35;
    const TOTAL_END = 2.95;

    const enterT = THREE.MathUtils.smoothstep(t / ENTER_END, 0, 1);
    const exitT = t > FLOW_END ? THREE.MathUtils.smoothstep((t - FLOW_END) / (TOTAL_END - FLOW_END), 0, 1) : 0;
    const visibilityFactor = t < ENTER_END ? enterT : (1 - exitT);
    const flowActive = t >= ENTER_END && t <= FLOW_END;
    const flowProgress = flowActive
      ? Math.max(0, Math.min(1, (t - ENTER_END) / (FLOW_END - ENTER_END)))
      : (t > FLOW_END ? 1 : 0);

    if (flowActive && !soundPlayedRef.current) {
      soundPlayedRef.current = true;
      if (mode === 'bubble_submerged') {
        labSound.playPour(1.6);
      } else {
        labSound.playTap?.();
      }
    }

    // Pace store delivery commits smoothly (~18 steps across flow window)
    if (flowProgress >= 1 || flowProgress - lastFractionRef.current >= 0.055 || (lastFractionRef.current === 0 && flowProgress > 0)) {
      commitFraction(flowProgress);
    }

    // Vessel mouth & interior coordinates in world space
    const interior = vesselInterior(receiver.type);
    const profile = getWorldVesselProfile(receiver.type, receiver.capacity_ml);
    const mouthW = vesselLocalToWorld(receiver, [0, interior.topY, 0]);
    const floorW = vesselLocalToWorld(receiver, [0, interior.floorY, 0]);
    const liquidSurfY = receiver.position[1] + vesselWorldLiquidSurfaceY(receiver);

    // Density-aware target nozzle Y inside the vessel:
    // - Submerged bubbling: near bottom below liquid surface
    // - Heavy dry gas (d >= 1): deep near vessel floor (downward delivery / upward air displacement)
    // - Light dry gas (d < 1): upper opening zone with upturned J-nozzle (upward delivery)
    const nozzleY = mode === 'bubble_submerged'
      ? Math.max(floorW[1] + 0.14, Math.min(liquidSurfY - 0.12, floorW[1] + (liquidSurfY - floorW[1]) * 0.25))
      : mode === 'downward_heavy'
        ? floorW[1] + 0.16
        : mouthW[1] - 0.14;

    const topEntryY = mouthW[1] + 0.36;
    const liftOffset = (1 - visibilityFactor) * 1.15;

    // 1. Cylinder placement & valve wheel rotation
    if (cylinderGroupRef.current) {
      const slideX = (1 - visibilityFactor) * (cylX >= targetPos[0] ? 1.6 : -1.6);
      cylinderGroupRef.current.position.set(cylX + slideX, cylBaseY, cylZ);
    }
    if (valveWheelRef.current) {
      valveWheelRef.current.rotation.y = flowActive ? t * 4.5 : 0;
    }

    // 2. Glass delivery tube assembly
    const tubeHeight = Math.max(0.28, topEntryY - nozzleY);
    if (tubeGroupRef.current && tubeStemRef.current) {
      tubeGroupRef.current.position.set(mouthW[0], nozzleY + liftOffset, mouthW[2]);
      tubeStemRef.current.position.y = tubeHeight / 2;
      tubeStemRef.current.scale.set(1, tubeHeight, 1);
    }

    // 3. Curved silicone gas hose connecting cylinder outlet to top of glass delivery tube
    if (hoseMeshRef.current) {
      const slideX = (1 - visibilityFactor) * (cylX >= targetPos[0] ? 1.6 : -1.6);
      const outletX = cylX + slideX + (cylX >= targetPos[0] ? -0.14 : 0.14);
      const outletY = cylBaseY + 1.88;
      const topTubeY = topEntryY + liftOffset;
      hosePoints[0].set(outletX, outletY, cylZ);
      hosePoints[1].set(THREE.MathUtils.lerp(outletX, mouthW[0], 0.32), Math.max(outletY, topTubeY) + 0.55, THREE.MathUtils.lerp(cylZ, mouthW[2], 0.3));
      hosePoints[2].set(THREE.MathUtils.lerp(outletX, mouthW[0], 0.72), Math.max(outletY, topTubeY) + 0.42, THREE.MathUtils.lerp(cylZ, mouthW[2], 0.7));
      hosePoints[3].set(mouthW[0], topTubeY, mouthW[2]);

      for (let i = 0; i < HOSE_SEGMENTS; i++) {
        hoseCurve.getPoint(i / HOSE_SEGMENTS, _a);
        hoseCurve.getPoint((i + 1) / HOSE_SEGMENTS, _b);
        _pos.copy(_a).add(_b).multiplyScalar(0.5);
        _dir.subVectors(_b, _a);
        const segLen = Math.max(0.001, _dir.length());
        _quat.setFromUnitVectors(_up, _dir.normalize());
        _scale.set(0.026, segLen * 1.06, 0.026);
        _mat4.compose(_pos, _quat, _scale);
        hoseMeshRef.current.setMatrixAt(i, _mat4);
      }
      hoseMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Submerged rising bubbles (when vessel has liquid)
    if (bubbleMeshRef.current) {
      const showBubbles = flowActive && mode === 'bubble_submerged';
      bubbleMeshRef.current.visible = showBubbles;
      if (showBubbles) {
        const riseSpan = Math.max(0.18, liquidSurfY - nozzleY);
        const maxR = Math.max(0.08, profile.mouthR * 0.52);
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const cycle = ((t * 1.75 + i / PARTICLE_COUNT) % 1);
          const spiral = i * 2.39996 + t * 5.2;
          const spread = (0.04 + cycle * 0.24) * maxR;
          const bx = mouthW[0] + Math.cos(spiral) * spread;
          const by = nozzleY + cycle * riseSpan;
          const bz = mouthW[2] + Math.sin(spiral) * spread;
          const r = 0.022 + 0.024 * Math.sin(cycle * Math.PI) + (i % 4) * 0.004;
          _pos.set(bx, by, bz);
          _quat.identity();
          _scale.set(r, r * 0.92, r);
          _mat4.compose(_pos, _quat, _scale);
          bubbleMeshRef.current.setMatrixAt(i, _mat4);
        }
        bubbleMeshRef.current.instanceMatrix.needsUpdate = true;
        // Subtle surface ripple at bubbling zone
        if (Math.floor(t * 9) !== Math.floor((t - dt) * 9)) {
          vfxBus.emit('surface:ripple', {
            vesselId: targetId,
            worldPoint: [mouthW[0], liquidSurfY, mouthW[2]],
            intensity: 0.34,
          });
        }
      }
    }

    // 5. Density-driven gas plume / pooling mist inside vessel (heavy sinks & pools upward; light rises rapidly!)
    if (plumeMeshRef.current) {
      const showPlume = flowActive;
      plumeMeshRef.current.visible = showPlume;
      if (showPlume) {
        const vesselH = Math.max(0.6, mouthW[1] - floorW[1]);
        const innerR = Math.max(0.15, profile.mouthR * 0.72);
        const camQuat = state.camera.quaternion;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const phase = ((t * (mode === 'upward_light' ? 1.35 : 0.72) + i / PARTICLE_COUNT) % 1);
          const ang = i * 2.399963 + t * 1.1;
          let px = mouthW[0];
          let py = nozzleY;
          let pz = mouthW[2];
          let size = 0.16;

          if (mode === 'downward_heavy') {
            // Heavy gas (d > 1): exits bottom tube, sinks onto vessel floor, spreads radially and pools upward!
            const poolHeight = Math.min(vesselH * 0.85, flowProgress * vesselH * 0.78);
            const rSpread = innerR * (0.18 + 0.78 * Math.pow(phase, 0.65));
            px = mouthW[0] + Math.cos(ang) * rSpread;
            py = floorW[1] + 0.08 + phase * Math.max(0.22, poolHeight);
            pz = mouthW[2] + Math.sin(ang) * rSpread;
            size = (0.22 + phase * 0.28) * Math.min(1.2, innerR * 1.6);
          } else if (mode === 'upward_light') {
            // Light gas (d < 1): exits upturned nozzle and billows briskly UPWARD into headspace & above rim!
            const rSpread = innerR * (0.12 + 0.62 * phase);
            px = mouthW[0] + Math.cos(ang) * rSpread;
            py = nozzleY + 0.06 + phase * (0.65 + (1 - Math.min(1, meta.relativeDensity)) * 0.65);
            pz = mouthW[2] + Math.sin(ang) * rSpread;
            size = (0.16 + phase * 0.34) * Math.sin(Math.min(1, phase * 1.15) * Math.PI);
          } else {
            // Submerged bubbling headspace wisp above liquid surface
            const rSpread = innerR * (0.15 + 0.55 * phase);
            px = mouthW[0] + Math.cos(ang) * rSpread;
            py = liquidSurfY + 0.06 + phase * (meta.densityClass === 'light' ? 0.75 : 0.28);
            pz = mouthW[2] + Math.sin(ang) * rSpread;
            size = (0.14 + phase * 0.24) * Math.sin(phase * Math.PI);
          }

          _pos.set(px, py, pz);
          _scale.setScalar(Math.max(0.001, size));
          _mat4.compose(_pos, camQuat, _scale);
          plumeMeshRef.current.setMatrixAt(i, _mat4);
        }
        plumeMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    if (t >= TOTAL_END) {
      completingRef.current = true;
      commitFraction(1);
      deliveryChainRef.current.finally(() => onComplete());
    }
  });

  return (
    <group name={`gas_delivery_${chemical}`}>
      {/* Pressurized Laboratory Gas Cylinder with Collar, Valve Wheel & Pressure Gauge */}
      <group ref={cylinderGroupRef} position={[cylX, cylBaseY, cylZ]}>
        {/* Heavy steel foot ring */}
        <mesh geometry={CYL_BASE_GEO} material={STEEL_DARK_MAT} position={[0, 0.06, 0]} dispose={null} />
        {/* Main pressurized cylinder body */}
        <mesh geometry={CYL_BODY_GEO} material={cylinderMat} position={[0, 0.84, 0]} castShadow dispose={null} />
        {/* Rounded shoulder dome */}
        <mesh geometry={CYL_DOME_GEO} material={collarMat} position={[0, 1.565, 0]} dispose={null} />
        {/* Neck collar */}
        <mesh geometry={CYL_COLLAR_GEO} material={BRASS_MAT} position={[0, 1.88, 0]} dispose={null} />
        {/* Valve stem */}
        <mesh geometry={CYL_VALVE_GEO} material={BRASS_MAT} position={[0, 2.04, 0]} dispose={null} />
        {/* Spinning handwheel valve */}
        <mesh ref={valveWheelRef} geometry={CYL_WHEEL_GEO} material={STEEL_DARK_MAT} position={[0, 2.16, 0]} rotation={[Math.PI / 2, 0, 0]} dispose={null} />
        {/* Regulator pressure gauge */}
        <group position={[cylX >= targetPos[0] ? -0.18 : 0.18, 1.98, 0.08]}>
          <mesh geometry={CYL_GAUGE_GEO} material={BRASS_MAT} rotation={[Math.PI / 2, 0, 0]} dispose={null} />
          <mesh position={[0, 0, 0.022]}>
            <circleGeometry args={[0.068, 16]} />
            <primitive object={GAUGE_FACE_MAT} attach="material" dispose={null} />
          </mesh>
        </group>
        {/* Front formula & relative density label */}
        {labelTex && (
          <mesh position={[0, 0.96, 0.326]}>
            <planeGeometry args={[0.48, 0.24]} />
            <meshBasicMaterial map={labelTex} />
          </mesh>
        )}
      </group>

      {/* Curved Flexible Silicone Hose */}
      <instancedMesh ref={hoseMeshRef} args={[HOSE_SEG_GEO, HOSE_MAT, HOSE_SEGMENTS]} count={HOSE_SEGMENTS} frustumCulled={false} dispose={null} />

      {/* Density-Aware Glass Delivery Tube inside Receiving Vessel */}
      <group ref={tubeGroupRef}>
        <mesh ref={tubeStemRef} geometry={TUBE_SEG_GEO} material={GLASS_TUBE_MAT} renderOrder={7} dispose={null} />
        {/* Upturned J-tip & lightweight collector baffle for light gases (M < 29 g/mol) in dry vessels */}
        {mode === 'upward_light' && (
          <group>
            <mesh position={[0.04, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.045, 0.02, 8, 16, Math.PI]} />
              <primitive object={GLASS_TUBE_MAT} attach="material" dispose={null} />
            </mesh>
            <mesh geometry={LIGHT_HOOD_GEO} material={GLASS_TUBE_MAT} position={[0, 0.22, 0]} renderOrder={7} dispose={null} />
          </group>
        )}
      </group>

      {/* Submerged Rising Gas Bubbles */}
      <instancedMesh ref={bubbleMeshRef} args={[BUBBLE_GEO, undefined, PARTICLE_COUNT]} count={PARTICLE_COUNT} visible={false} frustumCulled={false} renderOrder={6} dispose={null}>
        <meshPhysicalMaterial color={meta.plumeColor} transparent opacity={0.45} roughness={0.05} clearcoat={1.0} depthWrite={false} />
      </instancedMesh>

      {/* Density-Driven Gas Mist / Pooling Plume */}
      <instancedMesh ref={plumeMeshRef} args={[PLUME_GEO, undefined, PARTICLE_COUNT]} count={PARTICLE_COUNT} visible={false} frustumCulled={false} renderOrder={7} dispose={null}>
        <meshBasicMaterial
          map={softTex ?? undefined}
          color={meta.plumeColor}
          transparent
          opacity={meta.plumeOpacity}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
    </group>
  );
});
