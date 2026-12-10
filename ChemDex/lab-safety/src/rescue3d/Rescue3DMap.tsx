import React, { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { LabBaseRoom } from '../components/3d/lab/Architecture';
import { IslandBenches } from '../components/3d/lab/Benches';
import { ApparatusDetails } from '../components/3d/lab/ApparatusDetails';
import { LabDecor } from '../components/3d/lab/Decor';
import { PPEStation } from '../components/3d/lab/PPEStation';
import { HandwashSink } from '../components/3d/lab/Sinks';
import { StorageCabinets } from '../components/3d/lab/StorageCabinets';
import { WasteStation } from '../components/3d/lab/WasteStation';
import { FumeHood } from '../components/3d/lab/FumeHood';
import { StaticRoomBatch } from '../components/3d/lab/StaticRoomBatch';
import { PlayerModel } from '../components/3d/PlayerModel';
import {
  EmergencyShowerAsset,
  ExtinguisherCabinetAsset,
  FireBlanketAsset,
  FirstAidCabinetAsset,
  ScoopAsset,
  SpillCartAsset,
} from '../components/3d/assets/EmergencyAssets';
import { PrintedBoardAsset } from '../components/3d/assets/BoardAssets';
import { MirrorFrameAsset } from '../components/3d/assets/ScenePropAssets';
import { HoodMonitorAsset, HoodSashAsset } from '../components/3d/assets/StationAssets';
import { BeakerAsset, FlaskAsset, ReagentBottleAsset } from '../components/3d/assets/LabwareAssets';
import { BunsenAssemblyAsset, GasTapAsset } from '../components/3d/assets/CombustionAssets';
import { AssetLabel, Pipe, Ring, Solid } from '../components/3d/assets/AssetPrimitives';
import { EMERGENCY_SHOWER_LAYOUT, FUME_HOOD_LAYOUT } from '../data/scene/fixtureLayout';
import { useStore } from '../store/useStore';
import {
  RESCUE_PPE_STATION,
  RESCUE_TOOLS,
  type RescueToolId,
} from './rescue3dTypes';
import { rescueAvatarRef, useRescue3DStore } from './useRescue3DStore';

/** Turned steel bucket using Mode 1's LatheGeometry craftsmanship for Class-D Sand & Water Bucket stations. */
export function RescueBucketAsset({
  variant,
  withScoop = false,
}: {
  variant: 'sand' | 'water';
  withScoop?: boolean;
}) {
  const isSand = variant === 'sand';
  const shellPoints = useMemo(
    () =>
      [
        [0, 0.008],
        [0.125, 0.008],
        [0.132, 0.018],
        [0.168, 0.31],
        [0.174, 0.322],
        [0.164, 0.322],
        [0.158, 0.308],
        [0.124, 0.02],
        [0, 0.02],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
    []
  );

  const moundPoints = useMemo(
    () =>
      [
        [0, 0.255],
        [0.148, 0.255],
        [0.11, 0.295],
        [0.045, 0.315],
        [0, 0.32],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
    []
  );

  return (
    <group name={`asset-rescue-bucket-${variant}`}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[shellPoints, 36]} />
        <meshStandardMaterial
          color={isSand ? '#c79a4b' : '#58899c'}
          metalness={0.35}
          roughness={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Ring radius={0.132} at={[0, 0.022, 0]} tube={0.004} color="#7c8f99" />
      <Ring radius={0.171} at={[0, 0.318, 0]} tube={0.0045} color="#9fb3bd" />
      {/* Bail wire handle */}
      <Pipe
        points={[
          [-0.168, 0.31, 0],
          [-0.14, 0.43, 0.03],
          [0, 0.46, 0.035],
          [0.14, 0.43, 0.03],
          [0.168, 0.31, 0],
        ]}
        radius={0.0045}
        color="#9db1bc"
      />
      <Solid size={[0.075, 0.016, 0.018]} at={[0, 0.46, 0.035]} color="#475569" rounded />

      {/* Contents: granular silica sand mound or clear water meniscus */}
      {isSand ? (
        <mesh castShadow>
          <latheGeometry args={[moundPoints, 32]} />
          <meshStandardMaterial color="#e5cd8a" roughness={0.94} metalness={0.02} />
        </mesh>
      ) : (
        <mesh position={[0, 0.265, 0]}>
          <cylinderGeometry args={[0.152, 0.146, 0.02, 32]} />
          <meshStandardMaterial color="#7cc4d9" transparent opacity={0.68} roughness={0.08} metalness={0.05} />
        </mesh>
      )}

      <AssetLabel
        lines={isSand ? ['CÁT KHÔ · LOẠI D', 'CHỮA CHÁY KIM LOẠI', 'SiO₂ TRƠ'] : ['NƯỚC SẠCH', 'CẤM ĐỔ VÀO CỒN / Na']}
        size={[0.19, 0.11]}
        at={[0, 0.17, 0]}
        curveRadius={0.152}
        curveSlope={0.12}
        paper={isSand ? '#f4eed8' : '#e6f2f5'}
      />

      {withScoop && (
        <group position={[0.04, 0.31, 0.02]} rotation={[-0.35, 0.4, 0.2]} scale={0.78}>
          <ScoopAsset />
        </group>
      )}
    </group>
  );
}

/** Subtle floor station ring indicator so emergency pickups remain easy to spot from first-person eye level. */
function StationBeaconRing({
  position,
  color,
  active,
  radius = 0.38,
}: {
  position: [number, number, number];
  color: string;
  active: boolean;
  radius?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = active ? 1 + Math.sin(clock.elapsedTime * 4.5) * 0.08 : 1;
    ref.current.scale.set(s, s, 1);
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[position[0], 0.006, position[2]]}>
      <ringGeometry args={[radius * 0.82, radius, 32]} />
      <meshBasicMaterial color={color} transparent opacity={active ? 0.62 : 0.25} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Tactical overview avatar (only visible when cameraMode === 'overview' so FPS camera never clips its own head). */
function TacticalOverviewAvatar() {
  const groupRef = useRef<THREE.Group>(null);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const character = useStore((s) => s.character);
  const hasPPE = useRescue3DStore((s) => s.hasPPE);

  const playerState = useMemo(
    () => ({
      equipment: {
        hasGoggles: hasPPE,
        hasLabCoat: hasPPE,
        hasGloves: hasPPE,
        hasMask: hasPPE,
        hairTied: true,
        hasClosedShoes: true,
      },
      inventory: {
        hasFireExtinguisher: false,
        isHoldingTrash: false,
        heldTrashType: null,
        hasSweeper: false,
      },
      flags: {
        fireExtinguished: false,
        trashCount: 0,
        trash1Picked: false,
        trash2Picked: false,
        trash3Picked: false,
      },
    }),
    [hasPPE]
  );

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.set(rescueAvatarRef.x, 0, rescueAvatarRef.z);
      groupRef.current.rotation.y = rescueAvatarRef.yaw + Math.PI;
    }
  });

  if (cameraMode !== 'overview') return null;

  return (
    <group ref={groupRef} name="rescue-overview-avatar">
      <PlayerModel
        position={[0, 0, 0]}
        rotationY={0}
        isMoving={rescueAvatarRef.isMoving}
        player={playerState}
        character={character}
      />
    </group>
  );
}

export const Rescue3DMap: React.FC<{
  onFloorClick: (x: number, z: number) => void;
  onStationClick: (
    type: 'ppe' | 'tool' | 'hazard',
    id: string,
    interactPos: [number, number]
  ) => void;
}> = ({ onFloorClick, onStationClick }) => {
  const hasPPE = useRescue3DStore((s) => s.hasPPE);
  const carriedTool = useRescue3DStore((s) => s.carriedTool);
  const fumeHoodClosed = useRescue3DStore((s) => s.fumeHoodClosed);
  const eyewashActive = useRescue3DStore((s) => s.eyewashActive);
  const gasValveClosed = useRescue3DStore((s) => s.gasValveClosed);
  const hazards = useRescue3DStore((s) => s.hazards);

  const hasChlorineMission = hazards.some((h) => h.kind === 'chlorine_leak' && !h.solved);
  const hasGasMission = hazards.some((h) => h.kind === 'gas_valve_open' && !h.solved);

  return (
    <group name="rescue-mode1-authentic-lab">
      {/* Invisible floor raycast plane for optional tactical overview click-to-move */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (useRescue3DStore.getState().cameraMode === 'overview') {
            e.stopPropagation();
            onFloorClick(e.point.x, e.point.z);
          }
        }}
      >
        <planeGeometry args={[20, 15]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 1. Authentic Mode 1 Batched Room Architecture (20x15m walls, windows, ceiling ducts, sprinklers, doors) */}
      <StaticRoomBatch id="rescue-architecture">
        <LabBaseRoom />
      </StaticRoomBatch>

      {/* 2. Authentic Mode 1 Island Benches (4 benches with sinks, reagent racks, stools & fine glassware) */}
      <StaticRoomBatch id="rescue-benches">
        <IslandBenches />
      </StaticRoomBatch>
      <ApparatusDetails />

      {/* Bench 2 Bunsen & Master Gas Manifold Station */}
      <group
        position={[5.45, 0.901, -2.15]}
        onClick={(e) => {
          e.stopPropagation();
          const gasHazard = hazards.find((h) => h.kind === 'gas_valve_open' && !h.solved);
          if (gasHazard) onStationClick('hazard', gasHazard.id, gasHazard.interactPos);
        }}
      >
        <group position={[-0.45, 0, 0.1]}>
          <BunsenAssemblyAsset
            flame="off"
            airOpen
            gasOpen={hasGasMission && !gasValveClosed}
            tripod
          />
        </group>
        {/* Master emergency gas shutoff valve & pressure gauge on Bench 2 end */}
        <Solid size={[0.18, 0.16, 0.14]} at={[0, 0.08, 0]} color="#cbd5e1" rounded />
        <Pipe points={[[0, 0.16, 0], [0, 0.28, 0], [-0.45, 0.04, 0.26]]} radius={0.011} color="#b49a67" />
        <group position={[0, 0.16, 0]} scale={1.35}>
          <GasTapAsset open={hasGasMission && !gasValveClosed} />
        </group>
        <AssetLabel
          lines={['VAN GAS TỔNG', hasGasMission && !gasValveClosed ? 'ĐANG MỞ!' : 'ĐÃ KHÓA']}
          size={[0.15, 0.065]}
          at={[0, 0.09, 0.072]}
          ink={hasGasMission && !gasValveClosed ? '#991b1b' : '#1e3a2f'}
          paper={hasGasMission && !gasValveClosed ? '#fee2e2' : '#e6f4ea'}
        />
      </group>

      {/* 3. Authentic Mode 1 Teaching Wall, GHS Board, Periodic Table, Clock & Teacher Demo Bench */}
      <StaticRoomBatch id="rescue-decor">
        <LabDecor />
      </StaticRoomBatch>

      {/* Sulfur Powder S8 Station on Teacher Demo Bench */}
      <group
        position={RESCUE_TOOLS.sulfur.stationPos}
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('tool', 'sulfur', RESCUE_TOOLS.sulfur.interactPos);
        }}
      >
        <Solid size={[0.28, 0.014, 0.2]} at={[0, 0.007, 0]} color="#b8cbd0" rounded />
        {carriedTool !== 'sulfur' && (
          <group position={[-0.04, 0.014, 0]} scale={1.12}>
            <ReagentBottleAsset color="#eab308" />
          </group>
        )}
        <group position={[0.075, 0.014, 0.02]} scale={0.88}>
          <BeakerAsset color="#fef08a" fill={0.35} />
        </group>
        <AssetLabel
          lines={['BỘT LƯU HUỲNH · S₈', 'KHÓA THỦY NGÂN Hg']}
          size={[0.24, 0.055]}
          at={[0, 0.016, 0.095]}
          rotation={[-Math.PI / 3, 0, 0]}
          paper="#fef9c3"
          ink="#713f12"
        />
      </group>
      <StationBeaconRing
        position={[RESCUE_TOOLS.sulfur.interactPos[0], 0, RESCUE_TOOLS.sulfur.interactPos[1]]}
        color="#eab308"
        active={carriedTool !== 'sulfur' && hazards.some((h) => h.kind === 'mercury_spill' && !h.solved)}
      />

      {/* 4. South Wall: Authentic Mode 1 PPE Locker Bank, Mirror Frame, Handwash Sink & Water Bucket */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('ppe', 'ppe', RESCUE_PPE_STATION.interactPos);
        }}
      >
        <PPEStation />
      </group>
      <StationBeaconRing
        position={[RESCUE_PPE_STATION.interactPos[0], 0, RESCUE_PPE_STATION.interactPos[1]]}
        color={hasPPE ? '#10b981' : '#0284c7'}
        active={!hasPPE}
        radius={0.48}
      />
      <group position={[-0.8, 0, 7.16]} rotation={[0, Math.PI, 0]}>
        <MirrorFrameAsset />
      </group>
      <HandwashSink />

      {/* Clean Water Bucket Station beside Handwash Sink */}
      <group
        position={RESCUE_TOOLS.water_bucket.stationPos}
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('tool', 'water_bucket', RESCUE_TOOLS.water_bucket.interactPos);
        }}
      >
        {carriedTool !== 'water_bucket' && <RescueBucketAsset variant="water" />}
      </group>

      {/* 5. East Wall: Authentic Mode 1 Fume Hood (with animated Sash & Airflow Monitor), GHS Storage & Waste */}
      <FumeHood />
      <group
        position={FUME_HOOD_LAYOUT.position}
        rotation={[0, FUME_HOOD_LAYOUT.rotationY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          const clHazard = hazards.find((h) => h.kind === 'chlorine_leak' && !h.solved);
          if (clHazard) onStationClick('hazard', clHazard.id, clHazard.interactPos);
        }}
      >
        <HoodSashAsset height={hasChlorineMission && !fumeHoodClosed ? 0.84 : 0.18} animate />
        <HoodMonitorAsset alarm={hasChlorineMission && !fumeHoodClosed} />
        <group position={[-0.22, 0.871, 0.04]}>
          <BeakerAsset color="#bef264" fill={0.48} />
        </group>
        <group position={[0.18, 0.871, -0.05]}>
          <FlaskAsset color="#fde047" fill={0.42} />
        </group>
      </group>
      <StorageCabinets />
      <WasteStation />

      {/* 6. West Emergency Safety Wall: Mode 1 Extinguisher Cabinet, Fire Blanket, Sand Bucket, Spill Cart, First Aid & Emergency Shower */}
      <group
        position={RESCUE_TOOLS.co2.stationPos}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('tool', 'co2', RESCUE_TOOLS.co2.interactPos);
        }}
      >
        <ExtinguisherCabinetAsset open={carriedTool === 'co2'} />
      </group>
      <StationBeaconRing
        position={[RESCUE_TOOLS.co2.interactPos[0], 0, RESCUE_TOOLS.co2.interactPos[1]]}
        color="#dc2626"
        active={carriedTool !== 'co2' && hazards.some((h) => h.kind === 'ethanol_fire' && !h.solved)}
      />

      <group
        position={RESCUE_TOOLS.blanket.stationPos}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('tool', 'blanket', RESCUE_TOOLS.blanket.interactPos);
        }}
      >
        <FireBlanketAsset />
      </group>
      <StationBeaconRing
        position={[RESCUE_TOOLS.blanket.interactPos[0], 0, RESCUE_TOOLS.blanket.interactPos[1]]}
        color="#ea580c"
        active={carriedTool !== 'blanket' && hazards.some((h) => h.kind === 'ethanol_fire' && !h.solved)}
      />

      {/* Class-D Dry Sand Bucket Station */}
      <group
        position={RESCUE_TOOLS.sand.stationPos}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('tool', 'sand', RESCUE_TOOLS.sand.interactPos);
        }}
      >
        <Solid size={[0.46, 0.04, 0.46]} at={[0, 0.02, 0]} color="#cbd5e1" rounded />
        {carriedTool !== 'sand' && (
          <group position={[0, 0.04, 0]}>
            <RescueBucketAsset variant="sand" withScoop />
          </group>
        )}
      </group>
      <StationBeaconRing
        position={[RESCUE_TOOLS.sand.interactPos[0], 0, RESCUE_TOOLS.sand.interactPos[1]]}
        color="#ca8a04"
        active={carriedTool !== 'sand' && hazards.some((h) => h.kind === 'sodium_fire' && !h.solved)}
      />

      {/* Spill Kit Drum Cart */}
      <group
        position={RESCUE_TOOLS.spill_kit.stationPos}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onStationClick('tool', 'spill_kit', RESCUE_TOOLS.spill_kit.interactPos);
        }}
      >
        <SpillCartAsset open={carriedTool === 'spill_kit'} />
      </group>
      <StationBeaconRing
        position={[RESCUE_TOOLS.spill_kit.interactPos[0], 0, RESCUE_TOOLS.spill_kit.interactPos[1]]}
        color="#0284c7"
        active={carriedTool !== 'spill_kit' && hazards.some((h) => h.kind === 'acid_spill' && !h.solved)}
      />

      {/* First Aid Cabinet & Safety Evacuation Boards */}
      <group position={[-9.82, 1.25, 0.42]} rotation={[0, Math.PI / 2, 0]}>
        <FirstAidCabinetAsset open={false} />
      </group>
      <group position={[-9.85, 1.375, 4.85]} rotation={[0, Math.PI / 2, 0]}>
        <PrintedBoardAsset kind="evacuation" />
      </group>
      <group position={[-9.85, 1.375, 6.15]} rotation={[0, Math.PI / 2, 0]}>
        <PrintedBoardAsset kind="rules" />
      </group>

      {/* Emergency Shower & Eyewash Station (North-West Safety Corner) */}
      <group
        position={EMERGENCY_SHOWER_LAYOUT.position}
        rotation={[0, EMERGENCY_SHOWER_LAYOUT.rotationY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          const eyeHazard = hazards.find((h) => h.kind === 'eyewash_needed' && !h.solved);
          if (eyeHazard) onStationClick('hazard', eyeHazard.id, eyeHazard.interactPos);
        }}
      >
        <EmergencyShowerAsset shower={false} eyewash={eyewashActive} />
      </group>

      {/* Tactical overview avatar when peeking top-down map */}
      <TacticalOverviewAvatar />
    </group>
  );
};
