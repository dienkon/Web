import React, { Suspense, useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { AdaptivePerformance, initialDpr } from '../systems/performance/AdaptivePerformance';
import { WebGLRecoveryGuard } from '../systems/performance/WebGLRecoveryGuard';
import { useCoarsePointer } from '../systems/device/useCoarsePointer';
import { LabAtmosphere } from '../components/3d/fx/LabAtmosphere';
import { useStore } from '../store/useStore';
import {
  dist2D,
  resolveRescueCollision,
  type RescueToolId,
} from './rescue3dTypes';
import { rescueAvatarRef, useRescue3DStore } from './useRescue3DStore';
import { Rescue3DMap } from './Rescue3DMap';
import { Rescue3DHazards } from './Rescue3DHazards';
import { RescueFPSController, triggerRescueActionNow } from './RescueFPSController';
import { RescueFPSHands } from './RescueFPSHands';
import { RescueToolStreamFX } from './RescueToolStreamFX';

export { triggerRescueActionNow };

export const Rescue3DScene: React.FC = () => {
  const coarse = useCoarsePointer();
  const settings = useStore((s) => s.settings);
  const [dpr, setDpr] = useState(() => initialDpr(settings.graphicsQuality, coarse));
  const [contextLost, setContextLost] = useState(false);

  const handleFloorClick = useCallback((x: number, z: number) => {
    const state = useRescue3DStore.getState();
    if (state.phase !== 'playing') return;
    const [cx, cz] = resolveRescueCollision(x, z);
    rescueAvatarRef.target = { x: cx, z: cz };
  }, []);

  const handleStationClick = useCallback(
    (type: 'ppe' | 'tool' | 'hazard', id: string, interactPos: [number, number]) => {
      const state = useRescue3DStore.getState();
      if (state.phase !== 'playing') return;
      const d = dist2D(rescueAvatarRef.x, rescueAvatarRef.z, interactPos[0], interactPos[1]);
      if (d <= 2.45) {
        if (type === 'ppe') state.equipPPE();
        else if (type === 'tool') state.pickTool(id as RescueToolId);
        else state.interactWithHazard(id, false);
      } else if (state.cameraMode === 'overview') {
        rescueAvatarRef.target = {
          x: interactPos[0],
          z: interactPos[1],
          autoAction: { type, id },
        };
      }
    },
    []
  );

  const handleHazardClick = useCallback(
    (hazardId: string, interactPos: [number, number]) => {
      handleStationClick('hazard', hazardId, interactPos);
    },
    [handleStationClick]
  );

  return (
    <div className="game-input-surface absolute inset-0 bg-[#F7FAFD]">
      {contextLost && (
        <div
          data-ui
          role="alert"
          className="absolute inset-0 z-50 grid place-items-center bg-slate-900/80 p-4 text-center text-white backdrop-blur-sm"
        >
          <div className="max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-3">
            <h3 className="text-base font-extrabold">Ngữ cảnh WebGL tạm gián đoạn</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Đang chờ khôi phục GPU cho phòng Lab 3D. Nhấn nút bên dưới nếu cần tải lại nhanh.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              Tải lại cảnh 3D
            </button>
          </div>
        </div>
      )}
      <Canvas
        shadows={settings.graphicsQuality === 'ultra' || settings.graphicsQuality === 'high'}
        dpr={dpr}
        gl={{
          antialias: !['potato', 'low'].includes(settings.graphicsQuality),
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        <AdaptivePerformance onDprChange={setDpr} />
        <WebGLRecoveryGuard
          onContextLost={() => setContextLost(true)}
          onContextRestored={() => setContextLost(false)}
        />
        <PerspectiveCamera makeDefault position={[0, 1.62, 5.4]} fov={68} near={0.08} far={90} />

        {/* Mode 1 Sunlit Clinical White Lab Lighting & Atmosphere */}
        <color attach="background" args={['#F7FAFD']} />
        <fog attach="fog" args={['#F7FAFD', 24, 75]} />

        <ambientLight intensity={0.94} color="#ffffff" />
        <directionalLight
          castShadow={settings.graphicsQuality === 'ultra' || settings.graphicsQuality === 'high'}
          position={[8, 14, -10]}
          intensity={1.68}
          color="#FFF5E4"
          shadow-mapSize={settings.graphicsQuality === 'ultra' ? [1024, 1024] : [512, 512]}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-10, 8, 10]} intensity={0.6} color="#E6F7FA" />
        <pointLight position={[0, 3.5, 0]} intensity={0.88} color="#ffffff" distance={25} />

        <RescueFPSController />
        <RescueFPSHands />
        <RescueToolStreamFX />

        <Suspense fallback={null}>
          <Rescue3DMap onFloorClick={handleFloorClick} onStationClick={handleStationClick} />
          <Rescue3DHazards onHazardClick={handleHazardClick} />
          <LabAtmosphere />
        </Suspense>
      </Canvas>
    </div>
  );
};
