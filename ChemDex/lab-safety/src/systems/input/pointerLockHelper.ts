/**
 * Centralized FPS pointer-lock, control-state & focus recovery helper for Lab Safety
 * and Rescue 3D. Guarantees:
 * - Zero accidental tool activation on the click that acquires Pointer Lock
 * - Anti-spike clamping for rapid mouse movement
 * - Clean recovery across Esc, tab switches, blur, dialogs, and practice sessions
 */

export type FpsControlMode = 'menu' | 'fps' | 'approaching' | 'practice' | 'paused' | 'dialog';

let currentControlMode: FpsControlMode = 'menu';
let lockAcquiredAt = 0;
let lockExitedAt = 0;
let requesting = false;

export function getControlMode(): FpsControlMode {
  return currentControlMode;
}

export function setControlMode(mode: FpsControlMode): void {
  if (currentControlMode === mode) return;
  currentControlMode = mode;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lab:control-mode', { detail: { mode } }));
  }
}

export function markPointerLockAcquired(): void {
  lockAcquiredAt = performance.now();
}

export function markPointerLockExited(): void {
  lockExitedAt = performance.now();
}

export function wasPointerLockJustAcquired(graceMs = 220): boolean {
  return lockAcquiredAt > 0 && performance.now() - lockAcquiredAt < graceMs;
}

export function wasPointerLockRecentlyExited(cooldownMs = 1250): boolean {
  return lockExitedAt > 0 && performance.now() - lockExitedAt < cooldownMs;
}

/** Clamp raw Pointer Lock movementX/Y spikes when crossing monitor boundaries or moving rapidly. */
export function clampMouseDelta(delta: number, maxAbs = 160): number {
  if (!Number.isFinite(delta)) return 0;
  return Math.max(-maxAbs, Math.min(maxAbs, delta));
}

export function findActiveGameCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvases = document.querySelectorAll<HTMLCanvasElement>('canvas');
  for (let i = canvases.length - 1; i >= 0; i--) {
    const c = canvases[i];
    if (c.offsetWidth > 120 && c.offsetHeight > 120) {
      return c;
    }
  }
  return canvases[0] ?? null;
}

export function blurUiFocus(): void {
  if (typeof document === 'undefined') return;
  const active = document.activeElement;
  if (
    active instanceof HTMLElement &&
    active !== document.body &&
    !active.matches('input, textarea, select, [contenteditable="true"]')
  ) {
    try {
      active.blur();
    } catch {
      // ignore
    }
  }
}

export function requestLabPointerLock(canvas?: HTMLCanvasElement | null): void {
  blurUiFocus();
  const target = canvas ?? findActiveGameCanvas();
  if (!target || typeof target.requestPointerLock !== 'function') return;
  if (
    requesting ||
    document.pointerLockElement ||
    !document.hasFocus() ||
    !hasGameMouse() ||
    document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([data-practice])')
  ) {
    return;
  }
  try {
    const result = target.requestPointerLock() as unknown as Promise<void> | undefined;
    if (result && typeof result.catch === 'function') {
      requesting = true;
      result
        .catch(() => {
          document.dispatchEvent(new Event('pointerlockerror'));
        })
        .finally(() => {
          requesting = false;
        });
    }
  } catch {
    document.dispatchEvent(new Event('pointerlockerror'));
  }
}

/**
 * Call synchronously inside UI close button click handlers so the browser
 * honors the user gesture and immediately re-engages FPS pointer lock.
 */
export function resumeFPSAfterUiClose(): void {
  blurUiFocus();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lab:resume-fps'));
  }
  requestLabPointerLock();
}

export function hasGameMouse(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return matchMedia('(any-pointer:fine)').matches || matchMedia('(pointer:fine)').matches;
}

export const handSession = () => typeof document !== 'undefined' && !!document.querySelector('[data-practice]');
