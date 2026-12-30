import {useFpsCapture} from '../systems/input/useFpsCapture';
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { advancePlayerMotion } from '../core/simulation/PlayerMotion';
import { useStore } from '../store/useStore';
import { useReducedLabMotion } from '../systems/device/useReducedLabMotion';
import {
  RESCUE_PPE_STATION,
  RESCUE_TOOLS,
  RESCUE_TOOL_LIST,
  dist2D,
  type RescueFocusTarget,
  type RescueToolId,
} from './rescue3dTypes';
import { rescueAvatarRef, useRescue3DStore } from './useRescue3DStore';
import {
  blurUiFocus,
  requestLabPointerLock,
  markPointerLockAcquired,
  wasPointerLockJustAcquired,
  clampMouseDelta,
} from '../systems/input/pointerLockHelper';

const WALK_SPEED = 3.15; // m/s brisk emergency response walk
const SPRINT_SPEED = 4.75; // m/s sprint
const CROUCH_SPEED = 1.65; // m/s crouch
const STATION_REACH = 2.35; // meters
const TOOL_STREAM_REACH = 2.95; // meters for CO2 horn / sand scoop / powder stream
const _toTarget = new THREE.Vector3();
const _overviewCamPos = new THREE.Vector3(0, 17.5, 5.2);

/** Resolves what station or hazard the player is looking at (or standing right beside) in First-Person view. */
export function resolveFPSFocusTarget(
  camPos: THREE.Vector3,
  camForward: THREE.Vector3
): RescueFocusTarget | null {
  const state = useRescue3DStore.getState();
  if (state.phase !== 'playing') return null;

  const px = rescueAvatarRef.x;
  const pz = rescueAvatarRef.z;
  const toTarget = _toTarget;

  let bestScore = -Infinity;
  let bestTarget: RescueFocusTarget | null = null;

  // 1. Evaluate active unsolved hazards
  for (const h of state.hazards) {
    if (h.solved) continue;
    const isDirect = h.acceptedTools.includes('direct');
    const maxDist = isDirect ? STATION_REACH + 0.25 : TOOL_STREAM_REACH;
    const dCenter = dist2D(px, pz, h.position[0], h.position[2]);
    const dInteract = dist2D(px, pz, h.interactPos[0], h.interactPos[1]);
    const dist = Math.min(dCenter, dInteract);
    if (dist > maxDist) continue;

    // Aim point at hazard center
    toTarget.set(h.position[0] - camPos.x, h.position[1] + 0.18 - camPos.y, h.position[2] - camPos.z);
    const len3d = toTarget.length();
    const dot = len3d > 1e-4 ? toTarget.divideScalar(len3d).dot(camForward) : 1;
    if (dot < 0.38 && dist > 1.35) continue;

    // Check P.A.S.S base-of-fire aiming: ray height at horizontal distance to fire
    const isFire = h.kind === 'ethanol_fire' || h.kind === 'sodium_fire';
    let isBaseAim = false;
    if (isFire && len3d > 0.2) {
      const rayYAtFire = camPos.y + camForward.y * len3d;
      const relH = rayYAtFire - h.position[1];
      isBaseAim = relH >= -0.22 && relH <= 0.34 && dot >= 0.72;
    }

    const score = dot * 3.0 - dist * 0.45 + 0.45; // slight priority for active hazards when looking at them
    if (score > bestScore) {
      bestScore = score;
      const carried = state.carriedTool;
      let actionHint = 'Nhấn [E] xử lý';
      if (isDirect) {
        actionHint =
          h.kind === 'chlorine_leak'
            ? 'Nhấn [E] hạ kính Sash & bật hút gió'
            : h.kind === 'gas_valve_open'
              ? 'Nhấn [E] xoay khóa Van Khí Gas'
              : 'Nhấn [E] mở vòi Bồn Rửa Mắt';
      } else if (!carried) {
        actionHint = 'Cần lấy thiết bị cứu hộ phù hợp!';
      } else if (h.acceptedTools.includes(carried)) {
        actionHint = isBaseAim
          ? 'Giữ Chuột trái / [E] · Chuẩn GỐC LỬA P.A.S.S!'
          : `Giữ Chuột trái / [E] dùng ${RESCUE_TOOLS[carried].shortName}`;
      } else {
        actionHint = `CẢNH BÁO: ${RESCUE_TOOLS[carried].shortName} có thể phản ứng nguy hiểm!`;
      }

      bestTarget = {
        kind: 'hazard',
        id: h.id,
        title: h.shortLabel,
        subtitle: h.zoneLabel,
        actionHint,
        mode: isDirect ? 'instant' : 'hold',
        distance: dCenter,
        progress: h.progress,
        isBaseAim,
      };
    }
  }

  // 2. Evaluate PPE Locker Station
  {
    const dPpe = Math.min(
      dist2D(px, pz, RESCUE_PPE_STATION.position[0], RESCUE_PPE_STATION.position[2]),
      dist2D(px, pz, RESCUE_PPE_STATION.interactPos[0], RESCUE_PPE_STATION.interactPos[1])
    );
    if (dPpe <= STATION_REACH) {
      toTarget
        .set(
          RESCUE_PPE_STATION.position[0] - camPos.x,
          1.25 - camPos.y,
          RESCUE_PPE_STATION.position[2] - camPos.z
        )
        .normalize();
      const dot = toTarget.dot(camForward);
      if (dot >= 0.42 || dPpe <= 1.2) {
        const score = dot * 2.8 - dPpe * 0.4;
        if (score > bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'ppe',
            id: 'ppe',
            title: RESCUE_PPE_STATION.label,
            subtitle: state.hasPPE ? 'Đã trang bị đủ Kính · Áo · Găng' : 'Giảm 40% sát thương & +20 điểm',
            actionHint: state.hasPPE ? 'Đã mặc đủ bảo hộ PPE ✓' : 'Nhấn [E] mặc trọn bộ Bảo hộ PPE',
            mode: 'instant',
            distance: dPpe,
          };
        }
      }
    }
  }

  // 3. Evaluate 6 Emergency Tool Stations
  for (const tool of RESCUE_TOOL_LIST) {
    const dTool = Math.min(
      dist2D(px, pz, tool.stationPos[0], tool.stationPos[2]),
      dist2D(px, pz, tool.interactPos[0], tool.interactPos[1])
    );
    if (dTool > STATION_REACH) continue;
    const lookY = tool.stationPos[1] > 0.3 ? tool.stationPos[1] + 0.15 : 0.55;
    toTarget
      .set(tool.stationPos[0] - camPos.x, lookY - camPos.y, tool.stationPos[2] - camPos.z)
      .normalize();
    const dot = toTarget.dot(camForward);
    if (dot < 0.42 && dTool > 1.2) continue;
    const score = dot * 2.8 - dTool * 0.4;
    if (score > bestScore) {
      bestScore = score;
      const alreadyHolding = state.carriedTool === tool.id;
      bestTarget = {
        kind: 'tool',
        id: tool.id,
        title: tool.name,
        subtitle: tool.shortName,
        actionHint: alreadyHolding ? 'Đang cầm trên tay ✓' : `Nhấn [E] cầm ${tool.shortName}`,
        mode: 'instant',
        distance: dTool,
      };
    }
  }

  return bestTarget;
}

/** Triggers an immediate tap/key interaction with whatever station or direct control is focused. */
export function triggerRescueActionNow() {
  const state = useRescue3DStore.getState();
  if (state.phase !== 'playing') return;
  const focus = state.focusedTarget;
  if (!focus) return;

  if (focus.kind === 'ppe') {
    state.equipPPE();
  } else if (focus.kind === 'tool') {
    state.pickTool(focus.id as RescueToolId);
  } else if (focus.kind === 'hazard') {
    const h = state.hazards.find((item) => item.id === focus.id);
    if (!h || h.solved) return;
    if (h.acceptedTools.includes('direct') || !state.carriedTool || !h.acceptedTools.includes(state.carriedTool)) {
      state.interactWithHazard(h.id, false);
    } else {
      // Single tap also advances a noticeable burst (+38%) so mobile/accessibility taps always feel responsive
      state.applyToolStream(h.id, 0.5, focus.isBaseAim);
    }
  }
}

export const RescueFPSController: React.FC = () => {
  const { camera, gl } = useThree();
  const reduced = useReducedLabMotion();
  const settings = useStore((s) => s.settings);

  const phase = useRescue3DStore((s) => s.phase);
  const cameraMode = useRescue3DStore((s) => s.cameraMode);
  const minimapExpanded = useRescue3DStore((s) => s.minimapExpanded);
  const flashlightOn = useRescue3DStore((s) => s.flashlightOn);

  const keys = useRef<Record<string, boolean>>({});
  const mouseLeftHeld = useRef(false);
  const keyActionHeld = useRef(false);
  const velocity = useRef({ x: 0, z: 0 });
  const positionTuple = useRef<[number, number, number]>([rescueAvatarRef.x, 0, rescueAvatarRef.z]);
  const walkBobTimer = useRef(0);
  const tickAccum = useRef(0);
  const focusAccum = useRef(0);
  const wasOverlayBlockingRef = useRef(false);

  const cameraEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const camForward = useMemo(() => new THREE.Vector3(0, 0, -1), []);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const alarmLightRef = useRef<THREE.PointLight>(null);

  const isOverlayBlocking = phase !== 'playing' || minimapExpanded || cameraMode !== 'fps';

  const paused=useFpsCapture(gl.domElement,!isOverlayBlocking);
  // Release pointer lock cleanly whenever briefing, victory, failure, or tactical map opens;
  // restore crosshair & clear stale button focus when closing UI!
  useEffect(() => {
    if (isOverlayBlocking) {
      if (typeof document !== 'undefined' && document.pointerLockElement === gl.domElement) {
        try {
          document.exitPointerLock();
        } catch {
          // ignore
        }
      }
      rescueAvatarRef.pointerLocked = false;
      mouseLeftHeld.current = false;
      keyActionHeld.current = false;
      useRescue3DStore.getState().setUsingTool(false);
      gl.domElement.style.cursor = 'default';
    } else if (wasOverlayBlockingRef.current) {
      blurUiFocus();
      gl.domElement.style.cursor = document.pointerLockElement === gl.domElement ? 'none' : 'crosshair';
    }
    wasOverlayBlockingRef.current = isOverlayBlocking;
  }, [isOverlayBlocking, gl.domElement]);

  // Pointer Lock + Mouse Drag Look + Touch Look + Primary Spray Trigger
  useEffect(() => {
    const canvas = gl.domElement;
    const activeLookPointers = new Map<number, { x: number; y: number }>();
    let pressStart: { x: number; y: number } | null = null;
    let dragged = false;

    const isUiElement = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest('[data-ui]'));

    const canControlFPS = () => {
      const s = useRescue3DStore.getState();
      return !paused.current && s.phase === 'playing' && s.cameraMode === 'fps' && !s.minimapExpanded;
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === canvas;
      rescueAvatarRef.pointerLocked = locked;
      canvas.style.cursor = locked ? 'none' : 'crosshair';
      if (locked) {
        markPointerLockAcquired();
        blurUiFocus();
      } else {
        mouseLeftHeld.current = false;
        if (!keyActionHeld.current) useRescue3DStore.getState().setUsingTool(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!canControlFPS() || isUiElement(e.target)) return;

      if (e.pointerType === 'mouse') {
        if (e.button !== 0) return;
        pressStart = { x: e.clientX, y: e.clientY };
        dragged = false;
        if (document.pointerLockElement === canvas) {
          if (wasPointerLockJustAcquired()) return;
          mouseLeftHeld.current = true;
          const focus = useRescue3DStore.getState().focusedTarget;
          if (focus && (focus.kind !== 'hazard' || focus.mode === 'instant')) {
            triggerRescueActionNow();
          } else {
            useRescue3DStore.getState().setUsingTool(true);
          }
          return;
        }
      }

      // Drag look for touch and uncaptured mouse on the upper / right viewport outside HUD controls
      activeLookPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!canControlFPS()) return;
      const sens = 0.0022 * (settings.cameraSensitivity || 1);
      const invert = settings.invertY ? -1 : 1;

      if (e.pointerType === 'mouse' && document.pointerLockElement === canvas) return;


      const prev = activeLookPointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;
      if (pressStart && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 12) {
        dragged = true;
      }
      const touchScale = e.pointerType === 'touch' ? 1.55 : 1.15;
      rescueAvatarRef.lookDelta.x += dx * sens * touchScale;
      rescueAvatarRef.lookDelta.y += dy * sens * touchScale * invert;
    };

    const endPointer = (e: PointerEvent) => {
      activeLookPointers.delete(e.pointerId);
      if (e.pointerType === 'mouse') {
        mouseLeftHeld.current = false;
        if (!keyActionHeld.current) useRescue3DStore.getState().setUsingTool(false);
      }
      if (canvas.hasPointerCapture(e.pointerId)) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!canControlFPS() || isUiElement(e.target)) return;
      blurUiFocus();
      if (!dragged && document.pointerLockElement !== canvas) {
        requestLabPointerLock(canvas);
      }
    };

    const onResumeFps = () => {
      dragged = false;
      pressStart = null;
      activeLookPointers.clear();
      blurUiFocus();
      if (canControlFPS()) {
        canvas.style.cursor = document.pointerLockElement === canvas ? 'none' : 'crosshair';
      }
    };

    const mouse=(e:MouseEvent)=>{
      if(document.pointerLockElement!==canvas||!canControlFPS())return;
      const sens=.0022*(settings.cameraSensitivity||1);
      rescueAvatarRef.lookDelta.x+=clampMouseDelta(e.movementX)*sens;
      rescueAvatarRef.lookDelta.y+=clampMouseDelta(e.movementY)*sens*(settings.invertY?-1:1);
    };
    window.addEventListener('mousemove',mouse);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('lab:resume-fps', onResumeFps);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('mousemove',mouse);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('lab:resume-fps', onResumeFps);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endPointer);
      window.removeEventListener('pointercancel', endPointer);
      canvas.removeEventListener('click', onClick);
      canvas.style.cursor = 'default';
    };
  }, [gl.domElement, settings.cameraSensitivity, settings.invertY]);

  // Keyboard bindings (WASD, Shift sprint, Ctrl crouch, E interact/hold-spray, Q drop, F flashlight, M map, C view)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }
      if (paused.current) return;
      keys.current[e.code] = true;
      const state = useRescue3DStore.getState();
      if (state.phase !== 'playing') return;

      if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
        e.preventDefault();
        const focus = state.focusedTarget;
        if (focus && focus.kind === 'hazard' && focus.mode === 'hold') {
          keyActionHeld.current = true;
          state.setUsingTool(true);
          // Also apply immediate initial contact check (e.g. if empty hands or wrong tool)
          if (!state.carriedTool || !state.hazards.find((h) => h.id === focus.id)?.acceptedTools.includes(state.carriedTool)) {
            state.interactWithHazard(focus.id, false);
          }
        } else {
          triggerRescueActionNow();
        }
      } else if (e.code === 'KeyQ' && !e.repeat) {
        state.dropTool();
      } else if (e.code === 'KeyF' && !e.repeat) {
        state.toggleFlashlight();
      } else if (e.code === 'KeyM' && !e.repeat) {
        state.setMinimapExpanded(!state.minimapExpanded);
      } else if (e.code === 'KeyC' && !e.repeat) {
        state.setCameraMode(state.cameraMode === 'fps' ? 'overview' : 'fps');
      } else if ((e.code === 'ControlLeft' || e.code === 'KeyV') && !e.repeat) {
        rescueAvatarRef.isCrouching = !rescueAvatarRef.isCrouching;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
      if (e.code === 'KeyE' || e.code === 'Space') {
        keyActionHeld.current = false;
        if (!mouseLeftHeld.current) {
          useRescue3DStore.getState().setUsingTool(false);
        }
      }
    };

    const onBlur = () => {
      keys.current = {};
      mouseLeftHeld.current = false;
      keyActionHeld.current = false;
      rescueAvatarRef.joystick.x = 0;
      rescueAvatarRef.joystick.z = 0;
      useRescue3DStore.getState().setUsingTool(false);
    };

    const onVisibility = () => {
      if (document.hidden) onBlur();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    if(paused.current)return;
    const dt = Math.max(0, Math.min(rawDelta, 0.05));
    const state = useRescue3DStore.getState();

    // Ceiling red emergency strobe pulse when active hazards exist
    if (alarmLightRef.current) {
      const anyUnsolved = state.phase === 'playing' && state.hazards.some((h) => !h.solved);
      alarmLightRef.current.intensity = anyUnsolved
        ? 0.35 + Math.max(0, Math.sin(clock.elapsedTime * 7.2)) * 1.45
        : 0;
    }

    // 10 Hz mission timer & Lab Integrity simulation tick
    if (state.phase === 'playing') {
      tickAccum.current += dt;
      if (tickAccum.current >= 0.1) {
        state.tickSimulation(tickAccum.current);
        tickAccum.current = 0;
      }
    } else {
      tickAccum.current = 0;
    }

    // Briefing cinematic gentle overlook inside the 20x15m Mode 1 lab
    if (state.phase !== 'playing') {
      const t = clock.elapsedTime * 0.18;
      camera.position.set(Math.sin(t) * 2.2, 2.85, 5.8);
      camera.lookAt(0, 1.05, -1.5);
      return;
    }

    // Tactical top-down overview camera mode
    if (state.cameraMode === 'overview') {
      camera.position.lerp(_overviewCamPos, 1 - Math.exp(-7 * dt));
      camera.lookAt(0, 0, -0.2);
    }

    // Consume look deltas
    if (state.cameraMode === 'fps' && !state.minimapExpanded) {
      rescueAvatarRef.yaw -= rescueAvatarRef.lookDelta.x;
      rescueAvatarRef.pitch -= rescueAvatarRef.lookDelta.y;
      const maxPitch = (80 * Math.PI) / 180;
      rescueAvatarRef.pitch = Math.max(-maxPitch, Math.min(maxPitch, rescueAvatarRef.pitch));
    }
    rescueAvatarRef.lookDelta.x = 0;
    rescueAvatarRef.lookDelta.y = 0;
    rescueAvatarRef.rotY = rescueAvatarRef.yaw;

    // Movement integration via Mode 1's exact capsule collision & substepping solver
    const kbX =
      (keys.current['KeyD'] || keys.current['ArrowRight'] ? 1 : 0) -
      (keys.current['KeyA'] || keys.current['ArrowLeft'] ? 1 : 0);
    const kbFwd =
      (keys.current['KeyW'] || keys.current['ArrowUp'] ? 1 : 0) -
      (keys.current['KeyS'] || keys.current['ArrowDown'] ? 1 : 0);

    const inputX = kbX + rescueAvatarRef.joystick.x + rescueAvatarRef.dpad.x;
    const inputFwd = kbFwd - rescueAvatarRef.joystick.z - rescueAvatarRef.dpad.z;

    const sprinting = Boolean(keys.current['ShiftLeft'] || keys.current['ShiftRight']);
    rescueAvatarRef.isSprinting = sprinting && !rescueAvatarRef.isCrouching;

    const speed = rescueAvatarRef.isCrouching
      ? CROUCH_SPEED
      : sprinting
        ? SPRINT_SPEED
        : WALK_SPEED;

    positionTuple.current[0] = rescueAvatarRef.x;
    positionTuple.current[1] = 0;
    positionTuple.current[2] = rescueAvatarRef.z;

    if (Math.hypot(inputX, inputFwd) > 0.02) {
      rescueAvatarRef.target = null;
    }

    let movedDist = 0;
    if (state.cameraMode === 'fps' || Math.hypot(inputX, inputFwd) > 0.02) {
      movedDist = advancePlayerMotion(
        positionTuple.current,
        velocity.current,
        { x: inputX, y: inputFwd },
        state.cameraMode === 'fps' ? rescueAvatarRef.yaw : 0,
        speed,
        dt
      );
      rescueAvatarRef.x = positionTuple.current[0];
      rescueAvatarRef.z = positionTuple.current[2];
    } else if (rescueAvatarRef.target) {
      // Optional radar waypoint walk when in overview mode
      const dx = rescueAvatarRef.target.x - rescueAvatarRef.x;
      const dz = rescueAvatarRef.target.z - rescueAvatarRef.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.35) {
        const act = rescueAvatarRef.target.autoAction;
        rescueAvatarRef.target = null;
        if (act) {
          if (act.type === 'ppe') state.equipPPE();
          else if (act.type === 'tool') state.pickTool(act.id as RescueToolId);
          else state.interactWithHazard(act.id, false);
        }
      } else {
        movedDist = advancePlayerMotion(
          positionTuple.current,
          velocity.current,
          { x: dx / dist, y: -dz / dist },
          0,
          WALK_SPEED,
          dt
        );
        rescueAvatarRef.x = positionTuple.current[0];
        rescueAvatarRef.z = positionTuple.current[2];
        rescueAvatarRef.yaw = Math.atan2(-dx, -dz);
      }
    }

    rescueAvatarRef.isMoving = movedDist > 0.0015;

    // Eye height + smooth head bobbing in First-Person mode
    const targetEye = rescueAvatarRef.isCrouching ? 1.05 : 1.62;
    rescueAvatarRef.eyeHeight = THREE.MathUtils.damp(rescueAvatarRef.eyeHeight, targetEye, 10, dt);

    let bobY = 0;
    let bobX = 0;
    if (rescueAvatarRef.isMoving && !reduced && state.cameraMode === 'fps') {
      walkBobTimer.current += dt * (sprinting ? 13 : 9.5);
      bobY = Math.sin(walkBobTimer.current * 2) * 0.022;
      bobX = Math.cos(walkBobTimer.current) * 0.012;
    } else {
      walkBobTimer.current = 0;
    }

    if (state.cameraMode === 'fps') {
      cameraEuler.set(rescueAvatarRef.pitch, rescueAvatarRef.yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(cameraEuler);
      camera.position.set(
        rescueAvatarRef.x + bobX,
        rescueAvatarRef.y + rescueAvatarRef.eyeHeight + bobY,
        rescueAvatarRef.z
      );
    }

    // Update Flashlight SpotLight aligned with first-person gaze
    camForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    if (spotLightRef.current) {
      spotLightRef.current.position.copy(camera.position);
      spotTarget.position.copy(camera.position).addScaledVector(camForward, 6);
      spotTarget.updateMatrixWorld();
    }

    // Resolve live crosshair focus target at 15 Hz (zero 60 FPS Zustand churn!)
    focusAccum.current += dt;
    let focus = state.focusedTarget;
    if (focusAccum.current >= 0.066 || !focus) {
      focusAccum.current = 0;
      focus = resolveFPSFocusTarget(camera.position, camForward);
      state.setFocusedTarget(focus);
    }

    const sprayingNow =
      (mouseLeftHeld.current || keyActionHeld.current || rescueAvatarRef.isSpraying) &&
      Boolean(state.carriedTool);

    if (sprayingNow && focus && focus.kind === 'hazard') {
      state.applyToolStream(focus.id, dt, focus.isBaseAim);
    }
  });

  return (
    <>
      <primitive object={spotTarget} />
      <spotLight
        ref={spotLightRef}
        target={spotTarget}
        visible={flashlightOn}
        color="#f8fafc"
        intensity={flashlightOn ? 3.2 : 0}
        distance={16}
        angle={0.48}
        penumbra={0.45}
        decay={1.4}
      />
      <pointLight
        ref={alarmLightRef}
        position={[0, 3.62, -1.5]}
        color="#ef4444"
        intensity={0}
        distance={24}
      />
    </>
  );
};
