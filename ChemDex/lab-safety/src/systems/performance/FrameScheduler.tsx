import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useStore } from '../../store/useStore';
import { isSceneInputBlocked } from '../input/sceneInput';

/**
 * Native VSync frame scheduler:
 * - Active gameplay (medium/high/ultra/auto): drives at full native display VSync
 *   without drift-prone fixed-timestep accumulators that cause micro-stutter on 60/75/120/144Hz monitors!
 * - Low/potato mode: clean 30 fps pacing.
 * - Paused / UI modal open: relaxed 15 fps to save GPU/battery.
 */
export function FrameScheduler() {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    let frame = 0;
    let lastPaced = 0;
    let disposed = false;
    const tick = (time: number) => {
      if (disposed) return;
      frame = requestAnimationFrame(tick);
      if (document.hidden) {
        lastPaced = time;
        return;
      }
      const state = useStore.getState();
      const quality = state.settings.graphicsQuality;
      const isActiveGameplay = !!document.querySelector("[data-practice]") || state.cinematic || !isSceneInputBlocked(state);

      if (isActiveGameplay && quality !== 'potato' && quality !== 'low') {
        // Pure VSync lock: zero beat-frequency frame drops!
        invalidate();
        return;
      }

      const targetFps = isActiveGameplay ? 30 : 15;
      const minInterval = 1000 / targetFps - 1.5;
      if (time - lastPaced >= minInterval) {
        lastPaced = time;
        invalidate();
      }
    };
    const visible = () => {
      lastPaced = 0;
      if (!document.hidden) invalidate();
    };
    document.addEventListener('visibilitychange', visible);
    frame = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [invalidate]);
  return null;
}
