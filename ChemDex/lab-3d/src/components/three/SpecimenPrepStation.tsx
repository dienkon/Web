import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore, getChemical, getSolidMorphology } from '../../store/useAppStore';
import type { BenchSpecimenPiece, PendingBenchDrop } from '../../types/chemistry';
import {
  computeFreshCutSheen, normalizeBendPoints,
  createShapedMetalGeometry,
  getSolidMechanicalProfile,
} from '../../science/solidMechanicalProfile';
import { buildSlicedSpecimenGeometry } from '../../science/specimenSlicer';
import { metalFootprint, metalTileRotation, METAL_TILE_SCALE, prepPieceDisplayScale, onPrepTile, TRIPOD_TOP } from '../../engine/benchPrepEngine';
import { createStockSolidGeometry } from './stockSolidGeometry';
import { stockSolidMaterial } from '../../science/stockAppearance';
import { LAB_PHYSICS } from '../../engine/interactionEngine';
import { vesselInterior } from '../../science/vesselDimensions';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { vesselLocalToWorld } from '../../science/vesselScale';
import { prepLanding, type PrepLanding } from '../../handling/prepDropTarget';
import { geometryVolume } from '../../science/stockSolidGeometry';
import { CENTIMETERS_PER_SCENE_UNIT, SCENE_GRAVITY, scenePointToSI } from '../../science/sceneUnits';
import { vfxBus } from '../../vfx/bus';
import { labSound } from '../../utils/audio';
import { NOOP_RAYCAST } from '../../utils/raycast';

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _tilePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(LAB_PHYSICS.TABLE_SURFACE_Y + 0.062));
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(LAB_PHYSICS.TABLE_SURFACE_Y + 1.15));
const _hitPoint = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _dashDummy = new THREE.Object3D();
const _chipDummy = new THREE.Object3D();

const MAX_CUT_DASHES = 28;
const MAX_CUT_CHIPS = 14;

/** Builds the exact detailed 3D geometry for a prepared piece (sliced polygon OR cut/bent metal). */
function buildPreparedPieceGeometry(piece: BenchSpecimenPiece, normalizeUnitVolume = false): {
  geometry: THREE.BufferGeometry;
  hasDualMaterial: boolean;
} {
  const profile = getSolidMechanicalProfile(piece.formula);
  const morphology = getSolidMorphology(piece.formula);

  if (piece.polygon && piece.cutEdges && piece.polygon.length >= 3) {
    return {
      geometry: buildSlicedSpecimenGeometry(
        piece.polygon,
        piece.cutEdges,
        piece.thicknessRatio ?? 0.68,
        normalizeUnitVolume,
      ),
      hasDualMaterial: true,
    };
  }
  if (profile.canBend) {
    const geometry=createShapedMetalGeometry(morphology,piece.shape,piece.bendAmount,piece.lengthScale??1,piece.bendPoints);
    metalFootprint(piece,geometry.userData.specimenPath);
    return {
      geometry,
      hasDualMaterial: false,
    };
  }
  return {
    geometry: createStockSolidGeometry(morphology, piece.formula),
    hasDualMaterial: false,
  };
}

interface SpecimenPieceMeshProps {
  piece: BenchSpecimenPiece;
  isSelected: boolean;
  isBeingDragged: boolean;
  hudOpen: boolean;
  activeTool: 'scalpel' | 'bender' | 'forceps';
  onPointerDownPiece: (piece: BenchSpecimenPiece, clientX: number, clientY: number, localTilePt: [number, number], pointerId:number) => void;
  onDoubleCut: (piece: BenchSpecimenPiece) => void;
}

const SpecimenPieceMesh = React.memo(function SpecimenPieceMesh({
  piece,
  isSelected,
  isBeingDragged,
  hudOpen,
  activeTool,
  onPointerDownPiece,
  onDoubleCut,
}: SpecimenPieceMeshProps) {
  const profile = useMemo(() => getSolidMechanicalProfile(piece.formula), [piece.formula]);
  const chemical = useMemo(() => getChemical(piece.formula), [piece.formula]);
  const morphology = useMemo(() => getSolidMorphology(piece.formula), [piece.formula]);
  const baseMat = useMemo(() => stockSolidMaterial(chemical, morphology, piece.formula), [chemical, morphology, piece.formula]);

  const groupRef = useRef<THREE.Group>(null);
  const freshMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const scale = prepPieceDisplayScale(piece);

  const built = useMemo(() => buildPreparedPieceGeometry(piece, false), [
    piece.formula,
    piece.shape,
    piece.bendAmount,
    piece.lengthScale,
    piece.bendPoints,
    piece.thicknessRatio,
    piece.polygon,
    piece.cutEdges,
  ]);

  useEffect(() => () => built.geometry.dispose(), [built.geometry]);

  // Dual material array for polygon-sliced specimens: [0]=outer oxidized crust, [1]=gleaming fresh-cut cross-section
  const dualMaterials = useMemo(() => {
    if (!built.hasDualMaterial) return null;
    const isCrystal = profile.canCleave;
    const outer = new THREE.MeshStandardMaterial({
      color: isCrystal ? baseMat.color : profile.oxidizedColor,
      roughness: isCrystal ? Math.max(0.22, baseMat.roughness) : 0.56,
      metalness: isCrystal ? baseMat.metalness : 0.54,
      flatShading: isCrystal,
    });
    const fresh = new THREE.MeshStandardMaterial({
      color: profile.freshCutColor,
      emissive: isCrystal ? '#000000' : '#f1f5f9',
      emissiveIntensity: isCrystal ? 0 : 0.28,
      roughness: isCrystal ? 0.16 : 0.14,
      metalness: isCrystal ? Math.max(0.18, baseMat.metalness) : 0.78,
      envMapIntensity: isCrystal ? 1.5 : 2.1,
      flatShading: isCrystal,
    });
    freshMatRef.current = fresh;
    return [outer, fresh];
  }, [built.hasDualMaterial, profile.canCleave, profile.oxidizedColor, profile.freshCutColor, baseMat.color, baseMat.roughness, baseMat.metalness]);

  useEffect(() => () => {
    dualMaterials?.forEach(m => m.dispose());
  }, [dualMaterials]);

  const support = useAppStore(s => piece.tripodId ? s.burners[piece.tripodId]?.position : undefined);
  const tray = useAppStore(s => s.benchPrep?.position);
  const x = support && tray ? support[0] - tray[0] : piece.localOffset[0];
  const z = support && tray ? support[2] - tray[2] : piece.localOffset[1];
  const surface = support && tray ? support[1] + TRIPOD_TOP - tray[1] : onPrepTile(piece.localOffset) ? .058 : 0;
  const baseY = useMemo(() => {
    const vertices = built.geometry.getAttribute('position');
    const rotation = new THREE.Euler(...metalTileRotation(piece.shape));
    const pt = new THREE.Vector3();
    let bottom = Infinity;
    for (let i = 0; i < vertices.count; ++i) {
      pt.fromBufferAttribute(vertices, i);
      if (!built.hasDualMaterial) pt.applyEuler(rotation);
      bottom = Math.min(bottom, pt.y);
    }
    return surface + .002 - bottom * scale * (built.hasDualMaterial ? 1 : METAL_TILE_SCALE);
  }, [built, scale, surface, piece.shape]);

  // Animate real-time fresh-cut tarnish AND crisp Fruit-Jelly-style separation recoil pop
  useFrame(() => {
    const now = Date.now();
    if (built.hasDualMaterial && freshMatRef.current && profile.tarnishHalfLife_s > 0 && piece.freshCutAt_ms !== null) {
      const sheen = computeFreshCutSheen(piece.freshCutAt_ms, now, profile.tarnishHalfLife_s);
      _colorA.set(profile.oxidizedColor);
      _colorB.set(profile.freshCutColor);
      freshMatRef.current.color.copy(_colorA).lerp(_colorB, sheen);
      freshMatRef.current.roughness = 0.56 - sheen * 0.42;
      freshMatRef.current.metalness = 0.50 + sheen * 0.28;
      freshMatRef.current.emissiveIntensity = profile.canCleave ? 0 : sheen * 0.30;
    }
    if (groupRef.current) {
      let popX = 0;
      let popZ = 0;
      let popLift = 0;
      if (piece.popAt_ms && piece.popImpulse) {
        const dtMs = now - piece.popAt_ms;
        if (dtMs >= 0 && dtMs < 360) {
          const u = dtMs / 360;
          // Damped elastic separation pop: starts tight at cut seam (-1) -> slight overshoot (+0.16) -> settles (0)
          const ease = -Math.exp(-u * 6.5) * Math.cos(u * Math.PI * 1.45);
          popX = piece.popImpulse[0] * ease;
          popZ = piece.popImpulse[1] * ease;
          popLift = Math.sin(u * Math.PI) * 0.028 * Math.exp(-u * 2.5);
        }
      }
      groupRef.current.position.set(x + popX, baseY + popLift, z + popZ);
    }
  });

  if (isBeingDragged) return null;

  return (
    <group
      ref={groupRef}
      name={`prep_piece_${piece.id}`} position={[x, baseY, z]}
      rotation={[0, piece.rotationY ?? 0, 0]}
      onPointerDown={(e) => {
        if (hudOpen && activeTool === 'scalpel' && onPrepTile(piece.localOffset) && !support) return; // Tile plane handles continuous drag-to-slice seamlessly
        e.stopPropagation();
        const prep = useAppStore.getState().benchPrep;
        const lx = prep ? e.point.x - prep.position[0] : piece.localOffset[0];
        const lz = prep ? e.point.z - prep.position[2] : piece.localOffset[1];
        if(e.isPrimary!==false && e.button===0) onPointerDownPiece(piece, e.clientX, e.clientY, [lx, lz], e.pointerId);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!hudOpen) {
          useAppStore.getState().setBenchPrepHudOpen(true);
          return;
        }
        onDoubleCut(piece);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = !hudOpen
          ? 'grab'
          : activeTool === 'scalpel'
            ? 'crosshair'
            : activeTool === 'bender'
              ? 'ns-resize'
              : 'grab';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {/* Crisp subtle selection halo on the bright porcelain tile */}
      {isSelected && hudOpen && (
        <mesh position={[0, -baseY + surface + .003, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
          <ringGeometry args={[scale * 0.62, scale * 0.72, 32]} />
          <meshBasicMaterial color="#0ea5e9" transparent opacity={0.82} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}

      {built.hasDualMaterial && dualMaterials ? (
        <mesh
          geometry={built.geometry}
          material={dualMaterials}
          scale={[scale, scale, scale]}
          castShadow
          receiveShadow
        />
      ) : (
        <mesh
          geometry={built.geometry}
          scale={scale*METAL_TILE_SCALE}
          rotation={metalTileRotation(piece.shape)}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={baseMat.color}
            roughness={Math.max(0.14, baseMat.roughness)}
            metalness={Math.min(0.98, Math.max(0.72, baseMat.metalness))}
            envMapIntensity={1.65}
          />
        </mesh>
      )}
    </group>
  );
});

/**
 * Smooth, zero-stutter 3D parabolic lab-forceps delivery animation!
 * Carries each cut/bent piece from the porcelain tile (or drop cursor) up over
 * the target vessel mouth, opens the forceps jaws, and lets the exact piece fall
 * under real gravity into the liquid with splash droplets & concentric ripples.
 */
const BenchDropFlight = React.memo(function BenchDropFlight({ drop }: { drop: PendingBenchDrop }) {
  const forcepsRef = useRef<THREE.Group>(null);
  const jawLRef = useRef<THREE.Mesh>(null);
  const jawRRef = useRef<THREE.Mesh>(null);
  const pieceRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const impactedRef = useRef(false);
  const committedRef = useRef(false);

  const profile = useMemo(() => getSolidMechanicalProfile(drop.piece.formula), [drop.piece.formula]);
  const chemical = useMemo(() => getChemical(drop.piece.formula), [drop.piece.formula]);
  const morphology = useMemo(() => getSolidMorphology(drop.piece.formula), [drop.piece.formula]);
  const baseMat = useMemo(() => stockSolidMaterial(chemical, morphology, drop.piece.formula), [chemical, morphology, drop.piece.formula]);
  const built = useMemo(() => buildPreparedPieceGeometry(drop.piece, false), [drop.piece]);
  const scale = prepPieceDisplayScale(drop.piece);
  const physicalScale = useMemo(() => {
    const volume=geometryVolume(built.geometry);
    return volume>0 && chemical?.density ? Math.cbrt(drop.piece.mass_g/(chemical.density*volume))/CENTIMETERS_PER_SCENE_UNIT : scale;
  }, [built.geometry,chemical,drop.piece,scale]);
  const timing=useRef(0);
  const restRotation=useMemo(()=>metalTileRotation(drop.piece.shape),[drop.piece.shape]);

  const dualMaterials = useMemo(() => {
    if (!built.hasDualMaterial) return null;
    const isCrystal = profile.canCleave;
    return [
      new THREE.MeshStandardMaterial({
        color: isCrystal ? baseMat.color : profile.oxidizedColor,
        roughness: isCrystal ? Math.max(0.22, baseMat.roughness) : 0.52,
        metalness: isCrystal ? baseMat.metalness : 0.56,
      }),
      new THREE.MeshStandardMaterial({
        color: profile.freshCutColor,
        roughness: 0.08,
        metalness: isCrystal ? 0.25 : 0.96,
        envMapIntensity: 2.1,
      }),
    ];
  }, [built.hasDualMaterial, profile.canCleave, profile.oxidizedColor, profile.freshCutColor, baseMat.color, baseMat.roughness]);

  useEffect(() => () => {
    built.geometry.dispose();
    dualMaterials?.forEach(m => m.dispose());
  }, [built.geometry, dualMaterials]);

  useFrame((_, delta) => {
    if (committedRef.current) return;
    const state = useAppStore.getState();
    const vessel = state.vessels[drop.targetVesselId];
    if (!vessel || vessel.isShattered || vessel.isSealed) {
      committedRef.current = true;
      void state.commitPendingBenchDrop(drop.id);
      return;
    }

    if(state.isSimulationPaused || document.hidden) return;
    // Do not turn a short toss into seconds of slow motion on a busy renderer.
    elapsedRef.current += Math.min(elapsedRef.current===0?.07:.45,delta)*state.timeScale;
    const t = elapsedRef.current;

    const interior = vesselInterior(vessel.type);
    const mouthLocalY = interior?.topY ?? 0.9;
    const floorLocalY = interior?.floorY ?? -0.8;
    const hasLiquid = vessel.volume_ml > 0.25;
    const targetLocalY = hasLiquid ? vesselLiquidSurfaceY(vessel) : floorLocalY + 0.08;

    const mouthWorld = vesselLocalToWorld(vessel, [0, mouthLocalY + 0.44, 0]);
    const impactWorld = vesselLocalToWorld(vessel, [0, targetLocalY, 0]);
    const dropDistance = Math.max(0.25, mouthWorld[1] - impactWorld[1]);
    const fallDuration = Math.sqrt((2 * dropDistance) / SCENE_GRAVITY);

    if(!timing.current) timing.current=Math.min(.34,.095+.052*Math.hypot(
      drop.startWorldPos[0]-mouthWorld[0],drop.startWorldPos[1]-mouthWorld[1],drop.startWorldPos[2]-mouthWorld[2]));
    const carryDuration = timing.current;
    const openDuration = 0.064;
    const releaseAt = carryDuration + openDuration * 0.5;

    // Cubic arc from startWorldPos -> high arch -> mouthWorld
    const uCarry = Math.min(1, t / carryDuration);
    const smoothCarry = uCarry * uCarry * (3 - 2 * uCarry);
    const archLift = Math.sin(smoothCarry * Math.PI) * Math.min(.62,carryDuration*1.6);
    const carryX = THREE.MathUtils.lerp(drop.startWorldPos[0], mouthWorld[0], smoothCarry);
    const carryY = THREE.MathUtils.lerp(drop.startWorldPos[1], mouthWorld[1], smoothCarry) + archLift;
    const carryZ = THREE.MathUtils.lerp(drop.startWorldPos[2], mouthWorld[2], smoothCarry);

    if (forcepsRef.current) {
      const retract = THREE.MathUtils.smoothstep(t, releaseAt + 0.08, releaseAt + 0.48);
      forcepsRef.current.position.set(
        carryX + 0.48 + retract * 0.95,
        carryY + 0.14 + retract * 0.65,
        carryZ,
      );
      forcepsRef.current.rotation.set(0, 0, -0.32 + retract * 0.28);
      forcepsRef.current.visible = t < releaseAt + 0.48;
      const openFrac = THREE.MathUtils.smoothstep(t, carryDuration, carryDuration + openDuration);
      if (jawLRef.current) jawLRef.current.position.z = -(0.026 + openFrac * 0.048);
      if (jawRRef.current) jawRRef.current.position.z = 0.026 + openFrac * 0.048;
    }

    if (pieceRef.current) {
      const [rx,ry,rz]=built.hasDualMaterial ? [0,0,0] : restRotation;
      pieceRef.current.scale.setScalar(THREE.MathUtils.lerp(built.hasDualMaterial?1:METAL_TILE_SCALE,physicalScale/scale,smoothCarry));
      if (t < releaseAt) {
        pieceRef.current.visible = true;
        pieceRef.current.position.set(carryX, carryY, carryZ);
        pieceRef.current.rotation.set(rx*(1-smoothCarry),ry*(1-smoothCarry)+smoothCarry*.5,rz*(1-smoothCarry));
      } else {
        const fallT = t - releaseAt;
        const fallY = mouthWorld[1] - 0.5 * SCENE_GRAVITY * fallT * fallT;
        if (!impactedRef.current && fallT >= fallDuration) {
          impactedRef.current = true;
          // Retain the exact mesh at impact until the store accepts the dose.
          pieceRef.current.position.set(...impactWorld);
          pieceRef.current.rotation.set(fallDuration*3.8,.5+fallDuration*2.4,fallDuration*1.9);
          if (hasLiquid) {
            vfxBus.emit('pour:impact', {
              targetId: drop.targetVesselId,
              position: impactWorld,
              color: vessel.liquidColor || '#e0f2fe',
              volume_ml: Math.min(3.5, 1.0 + drop.piece.mass_g * 2.2),
            });
            vfxBus.emit('surface:ripple', {
              vesselId: drop.targetVesselId,
              worldPoint: impactWorld,
              intensity: Math.min(0.92, 0.46 + drop.piece.mass_g * 0.35),
            });
            labSound.playLiquidPlunge?.(Math.min(0.85, 0.45 + drop.piece.mass_g * 0.22));
          } else {
            labSound.playTap();
          }
          const impactVel = -SCENE_GRAVITY * fallDuration;
          const contacts = [{
            mass_g: drop.piece.mass_g,
            position_m: scenePointToSI(impactWorld),
            rotation: pieceRef.current.quaternion.toArray() as [number, number, number, number],
            velocity_m_s: scenePointToSI([0, impactVel, 0]),
            angularVelocity_rad_s: [3.8, 2.4, 1.9] as [number, number, number],
          }];
          committedRef.current = true;
          void state.commitPendingBenchDrop(drop.id, contacts);
        } else if (!impactedRef.current) {
          pieceRef.current.visible = true;
          pieceRef.current.position.set(mouthWorld[0], Math.max(impactWorld[1], fallY), mouthWorld[2]);
          pieceRef.current.rotation.set(fallT * 3.8, .5 + fallT * 2.4, fallT * 1.9);
        }
      }
    }
  });

  return (
    <group name={`bench_drop_flight_${drop.id}`}>
      {/* Sleek Stainless-Steel Laboratory Tweezers / Forceps */}
      <group ref={forcepsRef} position={drop.startWorldPos}>
        <mesh ref={jawLRef} position={[0, 0, -0.026]} rotation={[0, -0.04, 0.08]} castShadow>
          <boxGeometry args={[0.98, 0.028, 0.024]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.20} />
        </mesh>
        <mesh ref={jawRRef} position={[0, 0, 0.026]} rotation={[0, 0.04, 0.08]} castShadow>
          <boxGeometry args={[0.98, 0.028, 0.024]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.20} />
        </mesh>
      </group>

      {/* The EXACT Cut/Bent 3D Specimen Falling Into the Vessel */}
      <group ref={pieceRef} position={drop.startWorldPos}>
        {built.hasDualMaterial && dualMaterials ? (
          <mesh geometry={built.geometry} material={dualMaterials} scale={[scale, scale, scale]} castShadow />
        ) : (
          <mesh
            geometry={built.geometry}
            scale={scale}
            castShadow
          >
            <meshStandardMaterial
              color={baseMat.color}
              roughness={Math.max(0.14, baseMat.roughness)}
              metalness={Math.min(0.98, Math.max(0.72, baseMat.metalness))}
            />
          </mesh>
        )}
      </group>
    </group>
  );
});

export const SpecimenPrepStation = React.memo(function SpecimenPrepStation() {
  const benchPrep = useAppStore(state => state.benchPrep);
  const benchPrepHudOpen = useAppStore(state => state.benchPrepHudOpen);
  const draggingPrepPieceId = useAppStore(state => state.draggingPrepPieceId);
  const pendingBenchDrops = useAppStore(state => state.pendingBenchDrops);
  const selectPrepPiece = useAppStore(state => state.selectPrepPiece);
  const setBenchPrepHudOpen = useAppStore(state => state.setBenchPrepHudOpen);
  const cutBenchSpecimen = useAppStore(state => state.cutBenchSpecimen);
  const sliceBenchSpecimenLine = useAppStore(state => state.sliceBenchSpecimenLine);
  const shapeBenchSpecimen = useAppStore(state => state.shapeBenchSpecimen);
  const moveBenchSpecimen = useAppStore(state => state.moveBenchSpecimen);
  const setDraggingPrepPieceId = useAppStore(state => state.setDraggingPrepPieceId);
  const setPrepInteracting = useAppStore(state => state.setPrepInteracting);
  const dropBenchSpecimenToVessel = useAppStore(state => state.dropBenchSpecimenToVessel);
  const setHoveredVesselId = useAppStore(state => state.setHoveredVesselId);

  const { camera, gl } = useThree();
  const bladeToolRef = useRef<THREE.Group>(null);
  const pliersToolRef = useRef<THREE.Group>(null);
  const jawTopRef = useRef<THREE.Mesh>(null);
  const jawBotRef = useRef<THREE.Mesh>(null);
  const dragMeshRef = useRef<THREE.Group>(null);
  const cutDashesRef = useRef<THREE.InstancedMesh>(null);
  const cutPlaneRef = useRef<THREE.Mesh>(null);
  const cutChipsRef = useRef<THREE.InstancedMesh>(null);

  const landing = useRef<PrepLanding | null>(null);
  const ring = useRef<THREE.Mesh>(null);
  const rect = useRef<DOMRect | null>(null);
  useEffect(() => {
    const refresh = () => { rect.current = gl.domElement.getBoundingClientRect(); };
    const observer = new ResizeObserver(refresh);
    observer.observe(gl.domElement);
    window.addEventListener('scroll', refresh, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', refresh, true);
    };
  }, [gl]);
  const dragWorldPos = useRef(new THREE.Vector3(0, LAB_PHYSICS.TABLE_SURFACE_Y + 1.15, 2.35));

  // Hover & interactive pointer states on the porcelain tile (Fruit Jelly Studio style!)
  const hoverTileLocalRef = useRef<{ active: boolean; x: number; z: number }>({ active: false, x: 0.45, z: 0.12 });
  const sliceDragRef = useRef<{ active: boolean; start: [number, number]; end: [number, number] }>({
    active: false,
    start: [0, 0],
    end: [0, 0],
  });
  const bendDragRef = useRef<{
    active: boolean;
    pieceId: string;
    startY: number;
    startBend: number;
    recorded: boolean;
    points: number[];
    node: number;
    shape: BenchSpecimenPiece['shape'];
  } | null>(null);
  const pointer=useRef<number|null>(null);
  const pieceMoveDragRef = useRef<{
    pieceId: string;
    startClientX: number;
    startClientY: number;
    liftedOffTile: boolean;
  } | null>(null);

  // Subtle physical micro-shavings / crystal-cleave chip pool (ONLY for hard metals & brittle crystals)
  const chipStateRef = useRef<{
    triggerAt: number;
    color: string;
    chips: Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number }>;
  }>({ triggerAt: 0, color: '#cbd5e1', chips: [] });

  const intersectPointerWithPlane = (clientX: number, clientY: number, plane: THREE.Plane): THREE.Vector3 | null => {
    const bounds = rect.current ?? gl.domElement.getBoundingClientRect();
    _ndc.set(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    _raycaster.setFromCamera(_ndc, camera);
    return _raycaster.ray.intersectPlane(plane, _hitPoint) ? _hitPoint : null;
  };

  useEffect(() => {
    let scheduled=0;
    let latest: PointerEvent | undefined;
    const handlePointerMove = (e:PointerEvent)=>{
      if(e.pointerId!==pointer.current) return;
      latest=e;
      if(!scheduled) scheduled=requestAnimationFrame(()=>{
        scheduled=0;
        if(latest) move(latest);
      });
    };
    const move = (e: PointerEvent) => {
      const prep = useAppStore.getState().benchPrep;
      if (!prep) return;

      // 1. Active Fruit-Jelly-style drag-to-slice line
      if (sliceDragRef.current.active) {
        const hit = intersectPointerWithPlane(e.clientX, e.clientY, _tilePlane);
        if (hit) {
          const lx = Math.max(-0.74, Math.min(0.74, hit.x - prep.position[0]));
          const lz = Math.max(-0.48, Math.min(0.48, hit.z - prep.position[2]));
          sliceDragRef.current.end = [lx, lz];
          hoverTileLocalRef.current = { active: true, x: lx, z: lz };
        }
        return;
      }

      // 2. Active interactive 3D pliers drag-to-bend
      if (bendDragRef.current?.active) {
        const bSession = bendDragRef.current;
        const dy = (bSession.startY - e.clientY) / 140;
        if (!bSession.recorded && Math.abs(dy) < .02) return;
        const nextBend = Math.max(.15, Math.min(1, bSession.startBend + dy));
        const nextShape = bSession.shape === 'straight' ? 'free' : bSession.shape;
        const nodes = bSession.points.slice();
        nodes[bSession.node] += dy * 2;
        shapeBenchSpecimen(bSession.pieceId, nextShape, Math.round(nextBend * 100) / 100, !bSession.recorded, nodes);
        bSession.recorded = true;
        return;
      }

      // 3. Active forceps drag (reposition smoothly on tile OR lift off tile into a vessel!)
      const moveSession = pieceMoveDragRef.current;
      if (!moveSession) return;
      const moved = Math.hypot(e.clientX - moveSession.startClientX, e.clientY - moveSession.startClientY);
      if (moved < 5 && !moveSession.liftedOffTile) return;

      if (!moveSession.liftedOffTile) {
        moveSession.liftedOffTile = true;
        setDraggingPrepPieceId(moveSession.pieceId);
        document.body.style.cursor = 'grabbing';
      }
      const hit = intersectPointerWithPlane(e.clientX,e.clientY,_dragPlane);
      const state = useAppStore.getState();
      const bounds = rect.current;
      const outside = bounds && (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom);
      const target = landing.current = outside ? null : prepLanding(_raycaster.ray, state.vessels, state.burners, state.instrumentRinse?.bottleId);
      if (target) {
        dragWorldPos.current.set(...target.position);
        dragWorldPos.current.y += target.kind === 'table' ? .18 : .38;
      } else if (hit) dragWorldPos.current.copy(hit);
      const vesselId = target?.kind === 'vessel' ? target.id : null;
      if (state.hoveredVesselId !== vesselId) setHoveredVesselId(vesselId);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if(e.pointerId!==pointer.current) return;
      if(scheduled) cancelAnimationFrame(scheduled);
      scheduled=0;
      latest=undefined;
      move(e);
      pointer.current=null;
      // Commit drag-to-slice line!
      if (sliceDragRef.current.active) {
        const { start, end } = sliceDragRef.current;
        sliceDragRef.current.active = false;
        setPrepInteracting(false);
        document.body.style.cursor = 'default';
        sliceBenchSpecimenLine(start, end);
        return;
      }

      // Commit drag-to-bend!
      if (bendDragRef.current?.active) {
        bendDragRef.current = null;
        setPrepInteracting(false);
        document.body.style.cursor = 'default';
        (labSound as unknown as { playMetalBend?: () => void }).playMetalBend?.();
        return;
      }

      // Commit forceps move or vessel drop-in flight!
      const moveSession = pieceMoveDragRef.current;
      if (!moveSession) return;
      pieceMoveDragRef.current = null;
      setPrepInteracting(false);
      document.body.style.cursor = 'default';
      if (moveSession.liftedOffTile) {
        const target = landing.current;
        landing.current = null;
        setDraggingPrepPieceId(null);
        setHoveredVesselId(null);
        const prep = useAppStore.getState().benchPrep;
        if (target?.kind === 'vessel') {
          void dropBenchSpecimenToVessel(moveSession.pieceId, target.id, {
            animated: true,
            startWorldPos: dragWorldPos.current.toArray() as [number, number, number],
          });
        } else if (target?.kind === 'blocked') {
          const st = useAppStore.getState();
          st.showToast(st.language==='en' ? 'Choose an open vessel' : 'Chọn bình mở, còn nguyên vẹn', 'warning');
        } else if (prep && target) {
          moveBenchSpecimen(moveSession.pieceId, target.position[0] - prep.position[0],
            target.position[2] - prep.position[2], target.kind === 'tripod' ? target.id : undefined);
        }
      } else {
        // Quick click on a resting bench specimen while HUD is closed reopens the prep studio HUD!
        const moved = Math.hypot(e.clientX - moveSession.startClientX, e.clientY - moveSession.startClientY);
        if (moved < 5 && !useAppStore.getState().benchPrepHudOpen) {
          setBenchPrepHudOpen(true);
        }
      }
    };

    const cancel=(event?:Event)=>{
      if(pointer.current===null || (event && 'pointerId' in event && event.pointerId!==pointer.current)) return;
      if(scheduled) cancelAnimationFrame(scheduled);
      scheduled=0;
      latest=undefined;
      pointer.current=null;
      sliceDragRef.current.active=false;
      if (bendDragRef.current?.recorded) useAppStore.getState().undoBenchPrep();
      bendDragRef.current=null;
      pieceMoveDragRef.current=null;
      setDraggingPrepPieceId(null);
      setPrepInteracting(false);
      landing.current=null;
      setHoveredVesselId(null);
      document.body.style.cursor='default';
    };
    window.addEventListener('blur',cancel);
    window.addEventListener('pointercancel',cancel);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      cancel();
      window.removeEventListener('blur',cancel);
      window.removeEventListener('pointercancel',cancel);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [
    camera,
    gl,
    sliceBenchSpecimenLine,
    shapeBenchSpecimen,
    moveBenchSpecimen,
    setDraggingPrepPieceId,
    setPrepInteracting,
    setBenchPrepHudOpen,
    dropBenchSpecimenToVessel,
    setHoveredVesselId,
  ]);

  // Animate 3D cursor-following knife/shears, dashed cut guide line, bending pliers, & micro-shavings (0 allocs)
  useFrame((_, delta) => {
    const liveState = useAppStore.getState();
    const prep = liveState.benchPrep;
    if (!prep) return;
    const hudOpen = liveState.benchPrepHudOpen;
    const now = Date.now();
    const anim = prep.lastCutAnim;
    const isCuttingAnim = !!(anim && (anim.kind === 'cut' || anim.kind === 'cleave') && now - anim.at_ms < 380);

    // 1. Live dashed cut guide line + translucent steel cut plane (Fruit Jelly Studio style!)
    if (cutDashesRef.current && cutPlaneRef.current) {
      if (sliceDragRef.current.active) {
        const [x0, z0] = sliceDragRef.current.start;
        const [x1, z1] = sliceDragRef.current.end;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        const angle = Math.atan2(dz, dx);
        const visibleDashes = len > 0.03 ? Math.min(MAX_CUT_DASHES, Math.max(2, Math.floor(len / 0.048))) : 0;

        for (let i = 0; i < MAX_CUT_DASHES; i++) {
          if (i < visibleDashes) {
            const f = (i + 0.5) / visibleDashes;
            _dashDummy.position.set(x0 + dx * f, 0.063, z0 + dz * f);
            _dashDummy.rotation.set(0, -angle, 0);
            _dashDummy.scale.set(0.026, 0.004, 0.009);
          } else {
            _dashDummy.position.set(0, -99, 0);
            _dashDummy.scale.set(0, 0, 0);
          }
          _dashDummy.updateMatrix();
          cutDashesRef.current.setMatrixAt(i, _dashDummy.matrix);
        }
        cutDashesRef.current.instanceMatrix.needsUpdate = true;
        cutDashesRef.current.visible = visibleDashes > 0;

        cutPlaneRef.current.visible = len > 0.04;
        cutPlaneRef.current.position.set((x0 + x1) * 0.5, 0.16, (z0 + z1) * 0.5);
        cutPlaneRef.current.rotation.set(0, -angle, 0);
        cutPlaneRef.current.scale.set(Math.max(0.04, len), 0.21, 1);
      } else {
        cutDashesRef.current.visible = false;
        cutPlaneRef.current.visible = false;
      }
    }

    // 2. Cursor-following 3D Knife / Precision Lab Blade
    if (bladeToolRef.current) {
      if (isCuttingAnim && anim) {
        // Crisp downward chop & slice-through right along the committed cut vector!
        const u = (now - anim.at_ms) / 380;
        const chop = Math.sin(u * Math.PI);
        const sliceAngle = anim.cutAngleRad ?? 0;
        const cx = anim.position[0];
        const cz = anim.position[1];
        const dirX = Math.cos(sliceAngle);
        const dirZ = Math.sin(sliceAngle);
        const sweep = (u - 0.5) * 0.28;
        bladeToolRef.current.position.set(
          cx + dirX * sweep,
          0.11 + (1 - chop) * 0.16 - chop * 0.04,
          cz + dirZ * sweep,
        );
        bladeToolRef.current.rotation.set(0, -sliceAngle, -0.18 * Math.sin(u * Math.PI * 2));
      } else if (sliceDragRef.current.active) {
        // Track cursor directly along the drawn cut guide line!
        const [x0, z0] = sliceDragRef.current.start;
        const [x1, z1] = sliceDragRef.current.end;
        const angle = Math.atan2(z1 - z0, x1 - x0);
        bladeToolRef.current.position.set(x1, 0.22, z1);
        bladeToolRef.current.rotation.set(0, -angle, -0.16);
      } else if (hudOpen && prep.activeTool === 'scalpel' && hoverTileLocalRef.current.active) {
        // Float smoothly above cursor ready to slice (just like Fruit Jelly Studio's chef knife!)
        const tx = hoverTileLocalRef.current.x;
        const tz = hoverTileLocalRef.current.z;
        bladeToolRef.current.position.x = THREE.MathUtils.lerp(bladeToolRef.current.position.x, tx, 0.28);
        bladeToolRef.current.position.y = THREE.MathUtils.lerp(bladeToolRef.current.position.y, 0.23, 0.25);
        bladeToolRef.current.position.z = THREE.MathUtils.lerp(bladeToolRef.current.position.z, tz, 0.28);
        bladeToolRef.current.rotation.set(0, -0.45, -0.22);
      } else {
        // Rest neatly along right edge of ceramic mat
        bladeToolRef.current.position.x = THREE.MathUtils.lerp(bladeToolRef.current.position.x, 0.64, 0.14);
        bladeToolRef.current.position.y = THREE.MathUtils.lerp(bladeToolRef.current.position.y, 0.082, 0.14);
        bladeToolRef.current.position.z = THREE.MathUtils.lerp(bladeToolRef.current.position.z, 0.06, 0.14);
        bladeToolRef.current.rotation.set(0, Math.PI / 2 - 0.08, 0);
      }
    }

    // 3. Interactive 3D Bending Pliers (grips & squeezes live when bending!)
    if (pliersToolRef.current) {
      const activePiece = prep.pieces.find(p => p.id === prep.selectedPieceId) ?? prep.pieces[0];
      const liveBending = Boolean(bendDragRef.current?.active);
      const pulseAnim = !!(anim && anim.kind === 'bend' && now - anim.at_ms < 380);
      const squeeze = liveBending ? 0.85 : pulseAnim ? Math.sin(((now - anim!.at_ms) / 380) * Math.PI) : 0;

      if (hudOpen && prep.activeTool === 'bender' && activePiece && (liveBending || hoverTileLocalRef.current.active || pulseAnim)) {
        const px = activePiece.localOffset[0];
        const pz = activePiece.localOffset[1];
        pliersToolRef.current.position.x = THREE.MathUtils.lerp(pliersToolRef.current.position.x, px - 0.18, 0.24);
        pliersToolRef.current.position.y = THREE.MathUtils.lerp(pliersToolRef.current.position.y, 0.18 - squeeze * 0.04, 0.24);
        pliersToolRef.current.position.z = THREE.MathUtils.lerp(pliersToolRef.current.position.z, pz + 0.06, 0.24);
        pliersToolRef.current.rotation.set(0.18, 0.35 + squeeze * 0.22, -0.18 - squeeze * 0.18);
      } else {
        pliersToolRef.current.position.x = THREE.MathUtils.lerp(pliersToolRef.current.position.x, -0.62, 0.14);
        pliersToolRef.current.position.y = THREE.MathUtils.lerp(pliersToolRef.current.position.y, 0.084, 0.14);
        pliersToolRef.current.position.z = THREE.MathUtils.lerp(pliersToolRef.current.position.z, -0.16, 0.14);
        pliersToolRef.current.rotation.set(0, 0.35, 0);
      }
      if (jawTopRef.current) jawTopRef.current.rotation.y = 0.14 * (1 - squeeze * 0.72);
      if (jawBotRef.current) jawBotRef.current.rotation.y = -0.14 * (1 - squeeze * 0.72);
    }

    // 4. Material-specific micro-shavings / crystal fracture chips (zero fake confetti for butter-soft Na/K)
    if (cutChipsRef.current) {
      if (
        anim &&
        anim.at_ms !== chipStateRef.current.triggerAt &&
        (anim.shavingsKind === 'metal_snip' || anim.shavingsKind === 'crystal_chips') &&
        now - anim.at_ms < 120
      ) {
        chipStateRef.current.triggerAt = anim.at_ms;
        chipStateRef.current.color = anim.shavingsColor ?? '#cbd5e1';
        const count = anim.shavingsKind === 'crystal_chips' ? 12 : 8;
        chipStateRef.current.chips = Array.from({ length: count }, (_, idx) => {
          const ang = (idx / count) * Math.PI * 2 + (idx % 2) * 0.31;
          const spd = 0.28 + (idx % 3) * 0.14;
          return {
            x: anim.position[0],
            y: 0.12,
            z: anim.position[1],
            vx: Math.cos(ang) * spd,
            vy: 0.42 + (idx % 4) * 0.12,
            vz: Math.sin(ang) * spd,
            s: anim.shavingsKind === 'crystal_chips' ? 0.015 : 0.011,
          };
        });
        (cutChipsRef.current.material as THREE.MeshStandardMaterial).color.set(chipStateRef.current.color);
      }

      const age_s = (now - chipStateRef.current.triggerAt) / 1000;
      const alive = age_s >= 0 && age_s < 0.75 && chipStateRef.current.chips.length > 0;
      if (alive) {
        const dtStep = Math.min(0.04, delta);
        const chips = chipStateRef.current.chips;
        for (let i = 0; i < MAX_CUT_CHIPS; i++) {
          if (i < chips.length) {
            const c = chips[i];
            c.vy -= 2.4 * dtStep;
            c.x += c.vx * dtStep;
            c.y += c.vy * dtStep;
            c.z += c.vz * dtStep;
            if (c.y < 0.064) {
              c.y = 0.064;
              c.vx *= 0.45;
              c.vz *= 0.45;
              c.vy = 0;
            }
            const fade = Math.max(0, 1 - age_s / 0.75);
            _chipDummy.position.set(c.x, c.y, c.z);
            _chipDummy.rotation.set(age_s * 7 + i, age_s * 5, i);
            _chipDummy.scale.setScalar(c.s * fade);
          } else {
            _chipDummy.position.set(0, -99, 0);
            _chipDummy.scale.setScalar(0);
          }
          _chipDummy.updateMatrix();
          cutChipsRef.current.setMatrixAt(i, _chipDummy.matrix);
        }
        cutChipsRef.current.instanceMatrix.needsUpdate = true;
        cutChipsRef.current.visible = true;
      } else {
        cutChipsRef.current.visible = false;
      }
    }

    // 5. Lifted dragged piece preview
    if (dragMeshRef.current && useAppStore.getState().draggingPrepPieceId) {
      dragMeshRef.current.position.copy(dragWorldPos.current);
      dragMeshRef.current.rotation.y = 0;
      const target = landing.current;
      if (ring.current) {
        ring.current.visible = !!target && target.kind !== 'blocked';
        if (target) {
          ring.current.position.set(...target.position);
          ring.current.position.y += target.kind === 'table' ? .065 : .025;
          ring.current.scale.setScalar(target.radius);
        }
      }
    }
  });

  const draggedPiece = useMemo(
    () => (benchPrep && draggingPrepPieceId ? benchPrep.pieces.find(p => p.id === draggingPrepPieceId) ?? null : null),
    [benchPrep, draggingPrepPieceId],
  );
  const draggedBuilt = useMemo(
    () => (draggedPiece ? buildPreparedPieceGeometry(draggedPiece, false) : null),
    [draggedPiece],
  );
  useEffect(() => () => draggedBuilt?.geometry.dispose(), [draggedBuilt]);

  if (!benchPrep && pendingBenchDrops.length === 0) return null;

  const draggedChem = draggedPiece ? getChemical(draggedPiece.formula) : null;
  const draggedColor = draggedChem?.color ?? '#cbd5e1';

  return (
    <>
      {benchPrep && (
        <group name="specimen_prep_station" position={benchPrep.position}>
          {/* Crisp brushed silver-aluminum tray rim (clean bright studio lab aesthetic) */}
          <mesh position={[0, 0.018, 0]} receiveShadow castShadow>
            <boxGeometry args={[1.66, 0.036, 1.14]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.32} metalness={0.62} />
          </mesh>

          {/* Wide invisible Fruit-Jelly-Studio-style slice catcher zone around the tile
              (only mounted while HUD is open in Slice mode so resting bench specimens never block orbit/vessels) */}
          {benchPrepHudOpen && benchPrep.activeTool === 'scalpel' && (
            <mesh
              name="specimen_prep_slice_catcher"
              position={[0, 0.059, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerMove={(e) => {
                e.stopPropagation();
                const lx = e.point.x - benchPrep.position[0];
                const lz = e.point.z - benchPrep.position[2];
                hoverTileLocalRef.current = { active: true, x: lx, z: lz };
                document.body.style.cursor = 'crosshair';
              }}
              onPointerOut={() => {
                if (!sliceDragRef.current.active) {
                  hoverTileLocalRef.current.active = false;
                  document.body.style.cursor = 'default';
                }
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                const lx = e.point.x - benchPrep.position[0];
                const lz = e.point.z - benchPrep.position[2];
                if(pointer.current!==null || e.isPrimary===false || e.button!==0) return;
                pointer.current=e.pointerId;
                sliceDragRef.current = { active: true, start: [lx, lz], end: [lx, lz] };
                hoverTileLocalRef.current = { active: true, x: lx, z: lz };
                setPrepInteracting(true);
                document.body.style.cursor = 'crosshair';
              }}
            >
              <planeGeometry args={[3.4, 2.6]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          )}

          {/* Warm ivory/white glazed ceramic cutting tile (interactive pointer target!) */}
          <mesh
            name="specimen_prep_tile"
            position={[0, 0.044, 0]}
            receiveShadow
            castShadow
            onPointerMove={(e) => {
              if (!benchPrepHudOpen) return;
              e.stopPropagation();
              const lx = e.point.x - benchPrep.position[0];
              const lz = e.point.z - benchPrep.position[2];
              hoverTileLocalRef.current = { active: true, x: lx, z: lz };
              if (benchPrep.activeTool === 'scalpel') {
                document.body.style.cursor = 'crosshair';
              }
            }}
            onPointerOver={(e) => {
              if (!benchPrepHudOpen) {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }
            }}
            onPointerOut={() => {
              if (!sliceDragRef.current.active) {
                hoverTileLocalRef.current.active = false;
                document.body.style.cursor = 'default';
              }
            }}
            onClick={(e) => {
              if (!benchPrepHudOpen) {
                e.stopPropagation();
                setBenchPrepHudOpen(true);
              }
            }}
            onPointerDown={(e) => {
              if (!benchPrepHudOpen || benchPrep.activeTool !== 'scalpel') return;
              e.stopPropagation();
              const lx = e.point.x - benchPrep.position[0];
              const lz = e.point.z - benchPrep.position[2];
              if(pointer.current!==null || e.isPrimary===false || e.button!==0) return;
              pointer.current=e.pointerId;
              sliceDragRef.current = { active: true, start: [lx, lz], end: [lx, lz] };
              hoverTileLocalRef.current = { active: true, x: lx, z: lz };
              setPrepInteracting(true);
              document.body.style.cursor = 'crosshair';
            }}
          >
            <boxGeometry args={[1.56, 0.026, 1.04]} />
            <meshStandardMaterial color="#f8f7f3" roughness={0.22} metalness={0.02} />
          </mesh>

          {/* Subtle millimeter calibration ticks along front edge */}
          {[-0.6, -0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((tx, idx) => (
            <mesh key={idx} position={[tx, 0.058, 0.46]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
              <planeGeometry args={[idx % 2 === 0 ? 0.008 : 0.005, idx % 2 === 0 ? 0.072 : 0.042]} />
              <meshBasicMaterial color="#94a3b8" />
            </mesh>
          ))}

          {/* Fruit-Jelly-Studio-style Dashed Cut Guide Line */}
          <instancedMesh ref={cutDashesRef} args={[undefined, undefined, MAX_CUT_DASHES]} raycast={NOOP_RAYCAST} visible={false} renderOrder={8}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#0f172a" transparent opacity={0.88} depthTest={false} />
          </instancedMesh>

          {/* Subtle translucent vertical cut alignment plane while dragging */}
          <mesh ref={cutPlaneRef} raycast={NOOP_RAYCAST} visible={false} renderOrder={7}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#0ea5e9" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>

          {/* Material-authentic micro-shavings / cleavage chips on cut */}
          <instancedMesh ref={cutChipsRef} args={[undefined, undefined, MAX_CUT_CHIPS]} raycast={NOOP_RAYCAST} visible={false} renderOrder={6}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.82} />
          </instancedMesh>

          {/* High-Detail 3D Precision Lab Knife / Scalpel (follows cursor & slices along drawn line!) */}
          <group ref={bladeToolRef} position={[0.64, 0.082, 0.06]} rotation={[0, Math.PI / 2 - 0.08, 0]}>
            {/* Warm walnut / dark anodized ergonomic handle */}
            <mesh position={[0.20, 0.02, 0]} castShadow>
              <boxGeometry args={[0.34, 0.028, 0.042]} />
              <meshStandardMaterial color="#5c4033" roughness={0.48} metalness={0.08} />
            </mesh>
            {/* Brass rivets on handle */}
            <mesh position={[0.12, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.046, 10]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.9} />
            </mesh>
            <mesh position={[0.26, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.046, 10]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.9} />
            </mesh>
            {/* Mirror-polished beveled stainless steel blade */}
            <mesh position={[-0.14, 0, 0]} castShadow>
              <boxGeometry args={[0.36, 0.068, 0.008]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.09} metalness={0.97} envMapIntensity={2.0} />
            </mesh>
            {/* Razor lower cutting edge highlight */}
            <mesh position={[-0.14, -0.036, 0]}>
              <boxGeometry args={[0.35, 0.006, 0.004]} />
              <meshStandardMaterial color="#ffffff" roughness={0.04} metalness={1.0} />
            </mesh>
          </group>

          {/* Detailed 3D Lab Bending Pliers (shown for ductile metals or when Bender tool is active) */}
          {(benchPrep.activeTool === 'bender' || benchPrep.pieces.some(p => getSolidMechanicalProfile(p.formula).canBend)) && (
            <group ref={pliersToolRef} position={[-0.62, 0.084, -0.16]} rotation={[0, 0.35, 0]}>
              <mesh position={[-0.14, 0, 0.038]} rotation={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[0.26, 0.024, 0.026]} />
                <meshStandardMaterial color="#0284c7" roughness={0.45} metalness={0.08} />
              </mesh>
              <mesh position={[-0.14, 0, -0.038]} rotation={[0, -0.16, 0]} castShadow>
                <boxGeometry args={[0.26, 0.024, 0.026]} />
                <meshStandardMaterial color="#0284c7" roughness={0.45} metalness={0.08} />
              </mesh>
              {/* Steel hinge pivot */}
              <mesh position={[0.0, 0, 0]} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 0.028, 12]} />
                <meshStandardMaterial color="#64748b" roughness={0.28} metalness={0.9} />
              </mesh>
              {/* Hinged needle-nose steel jaws */}
              <mesh ref={jawTopRef} position={[0.10, 0, 0.016]} castShadow>
                <boxGeometry args={[0.20, 0.018, 0.018]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.18} metalness={0.94} />
              </mesh>
              <mesh ref={jawBotRef} position={[0.10, 0, -0.016]} castShadow>
                <boxGeometry args={[0.20, 0.018, 0.018]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.18} metalness={0.94} />
              </mesh>
            </group>
          )}

          {/* Interactive 3D Specimen Pieces on the Porcelain Tile */}
          {benchPrep.pieces.map(piece => (
            <SpecimenPieceMesh
              key={piece.id}
              piece={piece}
              isSelected={benchPrep.selectedPieceId === piece.id}
              isBeingDragged={draggingPrepPieceId === piece.id}
              hudOpen={benchPrepHudOpen}
              activeTool={benchPrep.activeTool}
              onPointerDownPiece={(p, clientX, clientY, localTilePt, pointerId) => {
                if(pointer.current!==null) return;
                pointer.current=pointerId;
                rect.current = gl.domElement.getBoundingClientRect();
                selectPrepPiece(p.id);
                const prof = getSolidMechanicalProfile(p.formula);
                if (benchPrepHudOpen && benchPrep.activeTool === 'bender' && prof.canBend && !p.tripodId) {
                  const path = metalFootprint(p);
                  const span = (path.at(-1)![0]-path[0][0]) * prepPieceDisplayScale(p);
                  const fraction = span > 0 ? .5 + (localTilePt[0]-p.localOffset[0])/span : .5;
                  bendDragRef.current = {
                    active: true,
                    pieceId: p.id,
                    startY: clientY,
                    startBend: p.bendAmount || 0.35,
                    recorded: false,
                    points: p.bendPoints ? normalizeBendPoints(p.bendPoints) : [0,0,0,0,0],
                    node: Math.max(0, Math.min(4, Math.round(fraction*4))),
                    shape: p.shape,
                  };
                  setPrepInteracting(true);
                  document.body.style.cursor = 'ns-resize';
                } else {
                  pieceMoveDragRef.current = {
                    pieceId: p.id,
                    startClientX: clientX,
                    startClientY: clientY,
                    liftedOffTile: false,
                  };
                  setPrepInteracting(true);
                }
              }}
              onDoubleCut={(p) => {
                const prof = getSolidMechanicalProfile(p.formula);
                if (prof.canCut || prof.canCleave) {
                  cutBenchSpecimen(p.id, 0.5);
                }
              }}
            />
          ))}
        </group>
      )}

      {/* Smooth Parabolic Forceps Drop-In Animations for Pieces Released into Vessels */}
      {pendingBenchDrops.map(drop => !drop.direct && (
        <BenchDropFlight key={drop.id} drop={drop} />
      ))}

      {/* Floating Lifted Preview while dragging a piece directly into a vessel */}
      {draggedPiece && draggedBuilt && (
        <group ref={dragMeshRef} position={dragWorldPos.current.toArray()}>
          <mesh geometry={draggedBuilt.geometry} rotation={draggedBuilt.hasDualMaterial?undefined:metalTileRotation(draggedPiece.shape)}
            scale={prepPieceDisplayScale(draggedPiece)*(draggedBuilt.hasDualMaterial?1:METAL_TILE_SCALE)} raycast={NOOP_RAYCAST} castShadow>
            <meshStandardMaterial color={draggedColor} roughness={0.22} metalness={0.85} />
          </mesh>
        </group>
      )}

      {draggedPiece && (
        <mesh ref={ring} visible={false} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
          <ringGeometry args={[.91, 1.1, 40]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
    </>
  );
});
