import { useEffect, useRef } from 'react';
import {
  hasGameMouse,
  requestLabPointerLock,
  handSession,
  markPointerLockAcquired,
  markPointerLockExited,
  wasPointerLockRecentlyExited,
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
    hint.textContent = 'WASD di chuyển · Di chuột xoay góc nhìn · E / Chuột trái tương tác · Esc tạm dừng';

    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.ui = 'resume';
    button.style.cssText =
      'width:100%;min-height:46px;background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;padding:12px 22px;border:1.5px solid #bae6fd;border-radius:14px;box-shadow:0 6px 20px rgba(37,99,235,0.35);font:700 15px system-ui,sans-serif;cursor:pointer';
    button.textContent = 'Tiếp tục · Khóa chuột điều khiển FPS';

    wrapper.append(button, hint);

    let wasCaptured = document.pointerLockElement === canvas;

    function update() {
      const captured = document.pointerLockElement === canvas;
      const inPractice = handSession();
      if (captured && !wasCaptured) {
        markPointerLockAcquired();
      } else if (!captured && wasCaptured) {
        markPointerLockExited();
      }
      wasCaptured = captured;

      paused.current = !captured && !inPractice;
      setControlMode(inPractice ? 'practice' : captured ? 'fps' : 'paused');
      if (!paused.current) {
        wrapper.remove();
        return;
      }
      inputManager.resetAll();
      button.textContent = 'Tiếp tục · Khóa chuột điều khiển FPS';
      hint.textContent = 'WASD di chuyển · Di chuột xoay góc nhìn · E / Chuột trái tương tác · Esc tạm dừng';
      if (!wrapper.isConnected) {
        document.body.appendChild(wrapper);
      }
    }

    function denied() {
      update();
      button.textContent = 'Nhấn lần nữa để khóa chuột FPS';
      hint.textContent = wasPointerLockRecentlyExited()
        ? 'Trình duyệt cần chờ ~1 giây sau khi nhấn Esc — hãy nhấn lại nút Tiếp tục.'
        : 'Trình duyệt chưa khóa chuột. Nhấn Tiếp tục để kích hoạt lại góc nhìn FPS.';
    }

    button.onclick = (e) => {
      e.stopPropagation();
      requestLabPointerLock(canvas);
    };

    const onBlur = () => {
      inputManager.resetAll();
      if (document.pointerLockElement === canvas) {
        try {
          document.exitPointerLock();
        } catch {}
      }
    };

    const onVisibility = () => {
      if (document.hidden) onBlur();
    };

    const guard = (e: KeyboardEvent) => {
      if (paused.current && !handSession() && /^(Key[WASDE]|Space|ShiftLeft|ShiftRight)$/.test(e.code)) {
        e.stopImmediatePropagation();
      }
    };

    document.addEventListener('pointerlockchange', update);
    document.addEventListener('pointerlockerror', denied);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', guard, true);
    update();

    if (navigator.userActivation?.isActive && !handSession()) {
      requestLabPointerLock(canvas);
    }

    return () => {
      paused.current = false;
      wrapper.remove();
      document.removeEventListener('pointerlockchange', update);
      document.removeEventListener('pointerlockerror', denied);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', guard, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [playing, canvas]);

  return paused;
}
