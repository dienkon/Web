import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { useLabTour } from '../../store/useLabTour';
import { vfxBus } from '../../vfx/bus';
import { useToolDockStore } from '../../handling/toolDock';
import { simulationFrameDt } from '../../core/clock';
import { CameraShakeProjection, createCameraShake, kickCameraShake, stepCameraShake } from '../../vfx/cameraShake';

// Preserve horizontal room for the bench and the rim of a focused beaker.
export function overviewScale(aspect: number) {
  return aspect > 0 ? Math.min(1.65, Math.max(1, .68 / aspect)) : 1;
}

export interface CameraControlsProps {
  /** Enable or disable orbit rotation */
  enableRotate?: boolean;
  /** Enable or disable zoom (dolly) */
  enableZoom?: boolean;
  /** Enable or disable camera panning */
  enablePan?: boolean;
  /** Damping factor for smooth camera motion */
  dampingFactor?: number;
  /** Distance limits */
  minDistance?: number;
  maxDistance?: number;
  /** Polar angle limits (vertical rotation) */
  minPolarAngle?: number;
  maxPolarAngle?: number;
  /** Azimuth angle limits (horizontal rotation) */
  minAzimuthAngle?: number;
  maxAzimuthAngle?: number;
}

/**
 * CameraControls Component for React Three Fiber
 * Provides rotation (orbit), zoom, and pan capabilities with smooth damping,
 * responsive bounds, and animated preset camera switching (Perspective, Top, Front, Side, Focus).
 */
export const CameraControls = React.memo(function CameraControls({
  enableRotate = true,
  enableZoom = true,
  enablePan = true,
  dampingFactor = 0.05,
  minDistance = 1.35,
  maxDistance = 25,
  minPolarAngle = 0.08,
  maxPolarAngle = Math.PI / 2 - 0.04,
  minAzimuthAngle,
  maxAzimuthAngle,
}: CameraControlsProps) {
  const { camera } = useThree();
  const scale = useThree(state => overviewScale(state.size.width / state.size.height));
  const manualView = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const presetRevision = useAppStore(state => state.cameraPresetRevision);
  const cameraPreset = useAppStore(state => state.cameraPreset);
  const cameraFocusPosition = useAppStore(state => state.cameraFocusPosition);
  const detailFocus = useAppStore(state => !!state.detailFocusId);
  const heatingView = useAppStore(state => {
    const type = state.detailFocusId && state.vessels[state.detailFocusId]?.type;
    return type === 'crucible' || type === 'evaporating_dish';
  });
  const tourFocus = useLabTour(state => state.active && !!state.vesselId);
  const isDraggingVessel = useAppStore(state => !!state.draggingVesselId || !!state.draggingPrepPieceId || state.isPrepInteracting);
  const isDraggingTool = useToolDockStore(state => state.dragging !== null);
  const cameraPanMode = useAppStore(state => state.cameraPanMode);
  const isScreenLocked = useAppStore(state => state.isScreenLocked);
  const isPouring = useAppStore(state => state.isPouring);
  const isPourTiltLocked = useAppStore(state => state.isPourTiltLocked);

  const { gl } = useThree();

  useEffect(() => {
    if (isScreenLocked) {
      gl.domElement.style.cursor = 'default';
    } else if (cameraPanMode) {
      gl.domElement.style.cursor = 'grab';
    } else {
      gl.domElement.style.cursor = 'default';
    }
  }, [isScreenLocked, cameraPanMode, gl]);

  // Target vectors for animated lerp transitions
  const targetCamPos = useRef(new THREE.Vector3(0, 5, 12));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const isTransitioning = useRef(false);
  const shakeState = useRef(createCameraShake());
  const shakeProjection = useRef(new CameraShakeProjection());

  useEffect(() => {
    const unsubExplosion = vfxBus.on('explosion', (e) => {
      kickCameraShake(shakeState.current, e.intensity, 0.6);
    });
    const unsubShake = vfxBus.on('camera:shake', e => kickCameraShake(shakeState.current, e.intensity, e.decay_s));

    return () => {
      unsubExplosion();
      unsubShake();
      shakeProjection.current.restore(camera);
    };
  }, [camera]);

  // Flush residual orbit damping without letting it move an already locked view.
  React.useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !isScreenLocked) return;
    const position = camera.position.clone();
    const target = controls.target.clone();
    controls.enableDamping = false;
    controls.update();
    camera.position.copy(position);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.update();
    manualView.current = true;
    isTransitioning.current = false;
  }, [camera, isScreenLocked]);

  useEffect(() => {
    const zoom = (event: Event) => {
      const controls = controlsRef.current;
      if (!controls?.enabled || !controls.enableZoom) return;
      const factor = (event as CustomEvent<number>).detail;
      if (factor !== .8 && factor !== 1.25) return;
      manualView.current = true;
      isTransitioning.current = false;
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
      controls.update();
    };
    window.addEventListener('lab:zoom', zoom);
    return () => window.removeEventListener('lab:zoom', zoom);
  }, [camera]);

  useEffect(() => {
    if (useAppStore.getState().isScreenLocked) return;
    manualView.current = false;
  }, [presetRevision, cameraPreset, cameraFocusPosition, detailFocus, tourFocus]);

  // Synchronize target camera coordinates with store camera preset or focus position
  useEffect(() => {
    if (manualView.current || useAppStore.getState().isScreenLocked) return;
    isTransitioning.current = true;

    if (cameraFocusPosition && detailFocus && !tourFocus) {
      // Look down through the open rim toward the specimen. Stay outside
      // the orbit minimum even in narrow viewports so interpolation can finish.
      const [x, y, z] = cameraFocusPosition;
      if (heatingView) {
        // Include the torch on the left and leave space below for touch controls.
        const portrait = scale > 1;
        targetLookAt.current.set(x - .53, y - (portrait ? 1.04 : .42), z + .43);
        targetCamPos.current.set(.16,.96,.28).setLength(Math.min(maxDistance,
          Math.max((portrait ? 7.3 : 5.15) * scale, minDistance + .1))).add(targetLookAt.current);
        return;
      }
      targetLookAt.current.set(x, y - 0.45, z);
      const distance = Math.min(maxDistance, Math.max(3.62 * scale, minDistance + 0.1));
      // Move the front graduations away from the centre of the sample.
      targetCamPos.current.set(0.4, 0.78, 0.482).setLength(distance).add(targetLookAt.current);
      return;
    }

    if (cameraFocusPosition) {
      targetLookAt.current.set(cameraFocusPosition[0], cameraFocusPosition[1] + 0.4, cameraFocusPosition[2]);
      targetCamPos.current.set(
        cameraFocusPosition[0] + (tourFocus ? 2.8 : 0),
        cameraFocusPosition[1] + 3.0,
        cameraFocusPosition[2] + 5.5
      );
      return;
    }

    switch (cameraPreset) {
      case 'top':
        // Top-down overhead view overlooking entire workbench
        // A target beyond OrbitControls' polar limit would interpolate forever.
        targetCamPos.current.setFromSphericalCoords(15, Math.max(.004, minPolarAngle), 0);
        targetLookAt.current.set(0, 0, 0);
        break;
      case 'front':
        // Eye-level frontal view facing instruments directly
        targetCamPos.current.set(0, 1.6, 11);
        targetLookAt.current.set(0, 0.2, 0);
        break;
      case 'side':
        // Lateral profile view
        targetCamPos.current.set(12, 2.5, 0);
        targetLookAt.current.set(0, 0.2, 0);
        break;
      case 'perspective':
      default:
        // Default angled 3D laboratory perspective
        targetCamPos.current.set(0, 5, 12);
        targetLookAt.current.set(0, 0, 0);
        break;
    }
    const offset = targetCamPos.current.sub(targetLookAt.current);
    offset.setLength(Math.min(maxDistance, offset.length() * scale)).add(targetLookAt.current);
  }, [presetRevision, cameraPreset, cameraFocusPosition, detailFocus, heatingView, minDistance, minPolarAngle, maxDistance, tourFocus, scale]);

  // Remove only the viewport overlay before OrbitControls updates at priority -1.
  const prefersReducedMotionRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => { prefersReducedMotionRef.current = e.matches; };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useFrame(() => shakeProjection.current.restore(camera), -2);

  // Preset interpolation and impulse rendering are independent.
  useFrame((_, delta) => {
    if (isTransitioning.current) {
      const posDistSq = camera.position.distanceToSquared(targetCamPos.current);
      const targetDistSq = controlsRef.current
        ? controlsRef.current.target.distanceToSquared(targetLookAt.current)
        : 0;

      if (posDistSq > 0.0001 || targetDistSq > 0.0001) {
        const step = Math.min(delta * 4.5, 0.25);
        camera.position.lerp(targetCamPos.current, step);
        if (controlsRef.current) {
          controlsRef.current.target.lerp(targetLookAt.current, step);
          controlsRef.current.update();
        }
      } else {
        isTransitioning.current = false;
      }
    }
    const shake = stepCameraShake(shakeState.current, simulationFrameDt(delta, useAppStore.getState()), prefersReducedMotionRef.current || isScreenLocked);
    shakeProjection.current.apply(camera, shake);
  });

  // Auto-lock controls while actively pouring, dragging a vessel in 3D space, or when screen is locked
  const isCameraFrozen = isDraggingTool || isDraggingVessel || isPourTiltLocked || isPouring;
  const controlsActive = !isCameraFrozen;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      onStart={() => {
        manualView.current = true;
        isTransitioning.current = false;
      }}
      enabled={controlsActive}
      enableRotate={enableRotate && !isCameraFrozen && !isScreenLocked}
      enableZoom={enableZoom && !isCameraFrozen}
      enablePan={enablePan && !isCameraFrozen && !isScreenLocked}
      enableDamping={true}
      dampingFactor={dampingFactor}
      minDistance={minDistance}
      maxDistance={maxDistance}
      minPolarAngle={minPolarAngle}
      maxPolarAngle={maxPolarAngle}
      minAzimuthAngle={minAzimuthAngle}
      maxAzimuthAngle={maxAzimuthAngle}
      mouseButtons={
        cameraPanMode
          ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
          : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
      }
      // Configure pan speed and key controls for intuitive laboratory inspection
      panSpeed={cameraPanMode ? 1.5 : 0.85}
      rotateSpeed={0.8}
      zoomSpeed={1.0}
    />
  );
});

export default CameraControls;
