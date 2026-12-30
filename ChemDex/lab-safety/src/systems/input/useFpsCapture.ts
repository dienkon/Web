import { useEffect, useRef } from 'react';
import {
  hasGameMouse,
  requestLabPointerLock,
  handSession,
  markPointerLockAcquired,
  markPointerLockExited,
  setControlMode,
} from './pointerLockHelper';
import { inputManager } from './InputManager';

// Unified FPS Pointer-Lock capture & pause overlay shared by Lab Safety and Rescue 3D.
export function useFpsCapture(canvas: HTMLCanvasElement, playing: boolean) {
  const paused = useRef(false);

  useEffect(() => {
    if (!playing) {
      paused.current = false;
      setControlMode(handSession() ? 'practice' : 'dialog');
      return;
    }
    if (!hasGameMouse()) {
      paused.current = false;
      setControlMode(handSession() ? 'practice' : 'fps');
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.dataset.ui = 'resume-overlay';
    wrapper.style.cssText =
      'position:fixed;z-index:19000;left:50%;top:46%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 24px;border-radius:20px;background:rgba(15,23,42,0.92);border:1.5px solid rgba(125,211,252,0.55);box-shadow:0 18px 48px rgba(2,6,23,0.48);color:#f8fafc;font-family:system-ui,sans-serif;text-align:center;max-width:min(360px,calc(100vw - 24px));backdrop-filter:blur(10px)';

    const hint = document.createElement('div');
    hint.style.cssText = 'font-size:12.5px;line-height:1.45;color:#cbd5e1';
    hint.textContent = 'WASD di chuyển · Kéo chuột để nhìn · E tương tác';

    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.ui = 'resume';
    button.style.cssText = 'width:100%;min-height:44px;background:#0369a1;color:white;padding:8px 16px;border-radius:12px;font:700 15px system-ui;cursor:pointer';
    button.textContent = 'Tiếp tục';
    wrapper.append(button, hint);

    // Unlocked play uses drag-to-look. Only a real loss of capture, Esc or
    // leaving the tab pauses input. Browsers can silently refuse pointer lock.
    let wasCaptured = document.pointerLockElement === canvas;
    function setPaused(value: boolean) {
      const practice = handSession();
      paused.current = value && !practice;
      setControlMode(practice ? 'practice' : paused.current ? 'paused' : 'fps');
      if (!paused.current) {
        wrapper.remove();
        return;
      }
      inputManager.resetAll();
      if (!wrapper.isConnected) document.body.appendChild(wrapper);
    }

    function update() {
      const captured = document.pointerLockElement === canvas;
      const lost = wasCaptured && !captured;
      if (captured && !wasCaptured) markPointerLockAcquired();
      if (lost) markPointerLockExited();
      wasCaptured = captured;
      if (captured) setPaused(false);
      else if (lost) setPaused(true);
    }

    button.onclick = (event) => {
      event.stopPropagation();
      setPaused(false);
      requestLabPointerLock(canvas);
    };

    const onBlur = () => {
      setPaused(true);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };

    const onVisibility = () => {
      if (document.hidden) onBlur();
    };

    const guard = (e: KeyboardEvent) => {
      if (handSession()) return;
      if (e.code === 'Escape' && !document.pointerLockElement && !e.repeat) {
        setPaused(!paused.current);
        e.stopImmediatePropagation();
      } else if (paused.current && /^(Key[WASDE]|Arrow.*|Space|ShiftLeft|ShiftRight)$/.test(e.code)) {
        e.stopImmediatePropagation();
      }
    };

    document.addEventListener('pointerlockchange', update);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', guard, true);
    setPaused(false);

    if (navigator.userActivation?.isActive && !handSession()) {
      requestLabPointerLock(canvas);
    }

    return () => {
      paused.current = false;
      wrapper.remove();
      document.removeEventListener('pointerlockchange', update);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', guard, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [playing, canvas]);

  return paused;
}
